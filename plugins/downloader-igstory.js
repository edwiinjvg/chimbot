import { precios, siHayTexto } from '../lib/economia.js'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { http } from '../lib/helpers/http.js'

// Historias de Instagram: Instagram exige iniciar sesión para verlas, así que se piden a lolhuman.xyz,
// que entra con sus propias cuentas. La key va en global.lolhuman de config.js (plan gratis: 10 al día)
const run = promisify(execFile)
const maxHistorias = 15

// lolhuman manda varios links por historia:
//  - fotos: la misma en muchos tamaños y recortes (etiqueta "regular_photo")
//  - videos: la portada ("video_first_frame_thumbnail") + el mp4
//  - fotos con música: la portada + un mp4 con la imagen quieta y la música
// La etiqueta viene escondida en el parámetro efg del link.
const etiqueta = link => {
  try {
    const efg = new URL(link).searchParams.get('efg')
    return JSON.parse(Buffer.from(decodeURIComponent(efg), 'base64').toString()).vencode_tag || ''
  } catch {
    return ''
  }
}
const esPortada = link => /first_frame_thumbnail/i.test(etiqueta(link))
const esVideo = link => /\.mp4(\?|$)/i.test(link)

// De cada foto se deja la versión más grande y sin recortar (se agrupan por ig_cache_key)
const claveHistoria = link => {
  try {
    const url = new URL(link)
    return url.searchParams.get('ig_cache_key')?.split('.')[0] || url.pathname.split('/').pop()
  } catch {
    return link
  }
}
const calidad = link => {
  let stp = ''
  try { stp = new URL(link).searchParams.get('stp') || '' } catch {}
  const recortada = /(^|_)c\d/.test(stp) ? -1e8 : 0
  const [, ancho, alto] = stp.match(/(?:^|_)[sp](\d+)x(\d+)/) || []
  const tamaño = ancho ? Number(ancho) * Number(alto) : 1e7 // sin tamaño en el link = la original
  return recortada + tamaño
}
const historias = links => {
  const grupos = new Map()
  for (const link of links.filter(l => !esPortada(l))) {
    const clave = claveHistoria(link)
    if (!grupos.has(clave) || calidad(link) > calidad(grupos.get(clave))) grupos.set(clave, link)
  }
  return [...grupos.values()]
}

// Un mp4 de historia puede ser un video de verdad o una foto con música (imagen quieta todo el tiempo).
// Si es foto con música, devuelve esa imagen en jpg; si es video, devuelve null.
async function fotoConMusica(video) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'igstory-'))
  try {
    const entrada = path.join(dir, 'historia.mp4')
    await fs.promises.writeFile(entrada, video)
    const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', entrada, '-map', '0:v:0', '-vf', 'freezedetect=n=0.003:d=0.5', '-f', 'null', '-'],
      { timeout: 60_000, maxBuffer: 10 * 1024 * 1024, windowsHide: true })
    // Quieta desde el principio y nunca vuelve a moverse
    const inicio = Number(stderr.match(/freeze_start: ([\d.]+)/)?.[1])
    if (!(inicio <= 0.5) || /freeze_end/.test(stderr)) return null

    const foto = path.join(dir, 'foto.jpg')
    await run('ffmpeg', ['-y', '-ss', '0.5', '-i', entrada, '-frames:v', '1', '-q:v', '2', foto], { timeout: 30_000, windowsHide: true })
    return await fs.promises.readFile(foto)
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

// Número de la historia a la que pertenece cada link (el mismo de instagram.com/stories/usuario/<número>).
// Viene en base64 dentro de ig_cache_key; los mp4 no lo traen, pero siempre van justo después de su portada.
const conNumero = links => {
  let anterior = null
  return links.map(link => {
    let numero = null
    try {
      const clave = new URL(link).searchParams.get('ig_cache_key')
      if (clave) numero = Buffer.from(decodeURIComponent(clave).split('.')[0], 'base64').toString()
    } catch {}
    if (!numero && esVideo(link)) numero = anterior
    if (numero) anterior = numero
    return { link, numero }
  })
}

// Usuario (y número de historia, si es el link de una) desde "@usuario", "usuario" o un link:
// instagram.com/usuario, instagram.com/stories/usuario o instagram.com/stories/usuario/<número>
const leerPedido = texto => {
  const enlace = texto.match(/instagram\.com\/(?:stories\/)?([\w.]+)(?:\/(\d{10,}))?/i)
  const usuario = (enlace?.[1] || texto).replace(/^@/, '')
  if (!/^[\w.]{1,30}$/.test(usuario) || /^(p|reel|reels|tv|stories|explore)$/i.test(usuario)) return {}
  return { usuario, numero: /instagram\.com\/stories\//i.test(texto) ? enlace?.[2] : undefined }
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const key = global.lolhuman?.key
  if (!key) {
    await m.reply(m.isOwner
      ? '_Falta la key de lolhuman: ponla en *global.lolhuman.key* de config.js (es gratis en api.lolhuman.xyz) y reinicia el bot._'
      : '_Las historias de Instagram todavía no están configuradas._')
    return false
  }

  const { usuario, numero } = leerPedido((args[0] || '').trim())
  if (!usuario) {
    await m.reply('_Escribe el usuario de Instagram o el link de una historia._')
    return false
  }

  await m.espera()
  try {
    const res = await fetch(`https://api.lolhuman.xyz/api/igstory/${encodeURIComponent(usuario)}?apikey=${key}`, { signal: AbortSignal.timeout(60_000) })
    const json = await res.json().catch(() => ({}))

    if (json.status !== 200) {
      const motivo = String(json.message || `HTTP ${res.status}`)
      if (/limit|quota|habis|exceed/i.test(motivo) || res.status === 429) {
        await m.reply('_Se acabaron los pedidos de historias de hoy, inténtalo mañana._ ⏳')
      } else if (/private|privat|not found|tidak|no story|kosong|internal server/i.test(motivo)) {
        // lolhuman responde "Internal server error" cuando la cuenta no tiene historias activas
        await m.reply(`_*@${usuario}* no tiene historias activas, es privada o no existe._`)
      } else {
        console.error('❌ igstory:', motivo.slice(0, 150))
        await m.reply(global.messages.error)
      }
      return false
    }

    let todos = (Array.isArray(json.result) ? json.result : []).filter(Boolean)
    // Con el link de una historia se manda solo esa
    if (numero) {
      todos = conNumero(todos).filter(h => h.numero === numero).map(h => h.link)
      if (!todos.length) {
        await m.reply('_No encontré esa historia, puede que ya haya vencido._')
        return false
      }
    }

    const links = historias(todos).slice(0, maxHistorias)
    if (!links.length) {
      await m.reply(`_*@${usuario}* no tiene historias activas, es privada o no existe._`)
      return false
    }

    for (const link of links) {
      const archivo = await http(link, { timeout: 60_000 })
      const buffer = Buffer.from(await archivo.arrayBuffer())
      if (esVideo(link) || /video/.test(archivo.headers.get('content-type') || '')) {
        const foto = await fotoConMusica(buffer).catch(() => null)
        if (foto) await conn.sendMessage(m.chat, { image: foto }, { quoted: m })
        else await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
      } else {
        await conn.sendMessage(m.chat, { image: buffer }, { quoted: m })
      }
    }
  } catch (e) {
    console.error('❌ igstory:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['igstory', 'ighistoria', 'ighistorias', 'igstories']
handler.diamonds = siHayTexto(precios.descarga)

export default handler
