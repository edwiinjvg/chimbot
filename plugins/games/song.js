import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import yts from 'yt-search'
import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { fragmentoAudio } from '../../lib/helpers/ytdlp.js'
import { getJson, getBuffer } from '../../lib/helpers/http.js'
import { economia } from '../../lib/economy.js'

const run = promisify(execFile)

const tiempoLimite = 30 * 1000
const segundosClip = 15
const emojiPista = '👍'

const limpiar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const huecos = titulo => titulo.split(' ').map(p => [...p].map((c, i) => i === 0 || !/[\p{L}\p{N}]/u.test(c) ? c : '_').join(' ')).join('   ')
const contiene =(texto, buscado) => ` ${limpiar(texto)} `.includes(` ${limpiar(buscado)} `)

const activos = new Map()
const preparando = new Set()

async function clipDeezer(cancion) {
  const artista = cancion.artista.split(/ y /i)[0]
  let pista
  for (const busqueda of [`artist:"${artista}" track:"${cancion.titulo}"`, `${artista} ${cancion.titulo}`]) {
    const { data = [] } = await getJson(`https://api.deezer.com/search?q=${encodeURIComponent(busqueda)}&limit=25`, { timeout: 10_000 })
    pista = data.filter(d => d.preview && contiene(d.title, cancion.titulo) && contiene(d.artist?.name, artista))
      .sort((a, b) => b.rank - a.rank)[0]
    if (pista) break
  }
  if (!pista) throw new Error(`no encontré ${cancion.titulo} en Deezer`)

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'cancion-'))
  try {
    const entrada = path.join(dir, 'preview.mp3')
    const salida = path.join(dir, 'clip.ogg')
    await fs.promises.writeFile(entrada, await getBuffer(pista.preview, { timeout: 15_000 }))
    await run('ffmpeg', [
      '-y', '-ss', '3', '-t', String(segundosClip), '-i', entrada,
      '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida
    ], { timeout: 30_000, windowsHide: true })
    return await fs.promises.readFile(salida)
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

async function clipYoutube(cancion) {
  const videos = (await yts(`${cancion.artista} ${cancion.titulo}`)).videos
  const video = videos.find(v => v.seconds >= 90 && v.seconds <= 600) || videos.find(v => v.seconds >= 60 && v.seconds <= 1200)
  if (!video) throw new Error(`no encontré ${cancion.titulo} en YouTube`)
  return fragmentoAudio(video.url, segundosClip)
}

let handler = async (m, { conn }) => {
  if (!m.isGroup) return m.reply(global.messages.group)
  if (activos.has(m.chat)) return m.reply('_Ya hay una canción en juego, ¡adivinen!_ 🎵')
  if (preparando.has(m.chat)) return m.reply('_Ya estoy buscando una canción, espera un momento..._ ⏳')

  const lista = leerDatos('game/song')
  if (!lista.length) return m.reply('_No hay canciones guardadas._')

  preparando.add(m.chat)
  await m.espera()
  let cancion, clip
  try {
    for (let intento = 0; intento < 3 && !clip; intento++) {
      cancion = elegirSinRepetir(`cancion:${m.chat}`, lista)
      try {
        clip = await clipDeezer(cancion).catch(e => {
          console.error('❌ cancion (Deezer):', e.message)
          return clipYoutube(cancion)
        })
      } catch (e) {
        console.error('❌ cancion:', e.message)
      }
    }
    if (!clip) {
      await m.reply(global.messages.error)
      return false
    }
  } finally {
    preparando.delete(m.chat)
  }

  const premio = economia.cancion.monedas
  const juego = { cancion, respuestas: [cancion.titulo, ...(cancion.acepta || [])].map(limpiar), pista: false, mensajes: new Set(), origen: m }
  activos.set(m.chat, juego)

  const audio = await conn.sendMessage(m.chat, { audio: clip, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie la adivinó._ ⏰\n- _Era *${cancion.titulo}* de *${cancion.artista}*._ 🎵`)
  }, tiempoLimite)
  const texto = await m.reply(`_¿Qué canción es?_ 🎵\n\n- _Tienen *${tiempoLimite / 1000}* segundos._ ⏳\n- _Premio: *${premio}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`)
  for (const enviado of [audio, texto]) if (enviado?.key?.id) juego.mensajes.add(enviado.key.id)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    juego.pista = true
    await conn.sendMessage(m.chat, { text: `- _Pista: *${huecos(juego.cancion.titulo)}*_ 💡\n- _Autor: *${juego.cancion.artista}*_ 🎤\n- _Género: *${juego.cancion.genero}*._ 🎶\n- _Ahora el premio es de *${Math.floor(economia.cancion.monedas / 2)}* monedas._ 🪙` }, { quoted: juego.origen })
    return true
  }

  if (!m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const intento = ` ${limpiar(m.text)} `
  if (intento.length > 80) return false
  if (!juego.respuestas.some(r => intento.includes(` ${r} `))) return false

  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = juego.pista ? Math.floor(economia.cancion.monedas / 2) : economia.cancion.monedas
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }

  await conn.sendMessage(m.chat, {
    text: `- _*¡${tag(m.sender)}* adivinó! Era *${juego.cancion.titulo}* de *${juego.cancion.artista}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['cancion', 'canción', 'song', 'adivinalacancion']
handler.exp = 0

export default handler
