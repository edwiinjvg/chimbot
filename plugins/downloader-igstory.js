import { http } from '../lib/helpers/http.js'

// Historias de Instagram: Instagram exige iniciar sesión para verlas, así que se piden a lolhuman.xyz,
// que entra con sus propias cuentas. La key va en global.lolhuman de config.js (plan gratis: 10 al día)
const maxHistorias = 15

// Usuario desde "@usuario", "usuario" o un link (instagram.com/usuario o instagram.com/stories/usuario)
const sacarUsuario = texto => {
  const link = texto.match(/instagram\.com\/(?:stories\/)?([\w.]+)/i)?.[1]
  const usuario = (link || texto).replace(/^@/, '')
  return /^[\w.]{1,30}$/.test(usuario) && !/^(p|reel|reels|tv|stories|explore)$/i.test(usuario) ? usuario : null
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const key = global.lolhuman?.key
  if (!key) {
    await m.reply(m.isOwner
      ? '_Falta la key de lolhuman: ponla en *global.lolhuman.key* de config.js (es gratis en api.lolhuman.xyz) y reinicia el bot._'
      : '_Las historias de Instagram todavía no están configuradas._')
    return false
  }

  const usuario = sacarUsuario((args[0] || '').trim())
  if (!usuario) {
    await m.reply(`_Escribe el usuario de Instagram, por ejemplo: *${usedPrefix + command} @usuario*_`)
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

    const links = (Array.isArray(json.result) ? json.result : []).filter(Boolean).slice(0, maxHistorias)
    if (!links.length) {
      await m.reply(`_*@${usuario}* no tiene historias activas, es privada o no existe._`)
      return false
    }

    for (const link of links) {
      // lolhuman solo da los links: si es foto o video se sabe por el tipo de archivo
      const archivo = await http(link, { timeout: 60_000 })
      const tipo = archivo.headers.get('content-type') || ''
      const buffer = Buffer.from(await archivo.arrayBuffer())
      if (/video/.test(tipo) || /\.mp4(\?|$)/i.test(link)) {
        await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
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

export default handler
