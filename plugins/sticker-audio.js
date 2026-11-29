import { createSticker } from '../lib/sticker.js'
import { enviarStickerAudio, tieneSonido, maxSegundos } from '../lib/helpers/stickerAudio.js'

// Sticker que suena al tocarlo.
//   Video con sonido -> usa el sonido del mismo video.
//   Foto, sticker o video sin sonido -> el bot espera un audio o nota de voz.
const tiempoEspera = 2 * 60 * 1000
const pendientes = new Map() // `${chat}|${persona}` -> { webp, animado, timer }

const clave = m => `${m.chat}|${m.sender}`
const esMedia = x => x && (x.mtype === 'stickerMessage' || /^(image|video)\//.test(x.mimetype || ''))

const avisoSeparado = '_No pude unir el sonido al sticker, así que te los mandé por separado._'

let handler = async (m, { conn, usedPrefix, command }) => {
  const src = esMedia(m) ? m : esMedia(m.quoted) ? m.quoted : null
  if (!src) {
    await m.reply([
      `- _Responde a una *foto, video o sticker* con *${usedPrefix + command}*._ 🔊`,
      '- _Si es un video con sonido, el sticker usa ese mismo sonido._',
      `- _Si no, después mandas un *audio o nota de voz* (máx. ${maxSegundos} s)._`
    ].join('\n'))
    return false
  }

  const esVideo = src.mimetype.startsWith('video/')
  if (esVideo && (src.msg?.seconds || 0) > maxSegundos) {
    await m.reply(`_El video debe durar máximo *${maxSegundos}* segundos._`)
    return false
  }

  await m.espera()
  const buffer = await src.download()
  const esSticker = src.mtype === 'stickerMessage'
  const webp = esSticker ? buffer : await createSticker(buffer, { isVideo: esVideo })
  const animado = esSticker ? !!src.msg?.isAnimated : esVideo

  if (esVideo && !src.msg?.gifPlayback && await tieneSonido(buffer)) {
    if (!(await enviarStickerAudio(conn, m.chat, webp, buffer, { animado, quoted: m }))) await m.reply(avisoSeparado)
    return
  }

  clearTimeout(pendientes.get(clave(m))?.timer)
  const timer = setTimeout(() => pendientes.delete(clave(m)), tiempoEspera)
  pendientes.set(clave(m), { webp, animado, timer })

  await m.reply(`_Ahora manda un *audio o nota de voz* (máx. ${maxSegundos} s). Tienes 2 minutos._ 🎙️`)
}

// El audio que se estaba esperando (o una respuesta a un audio)
handler.before = async (m, { conn }) => {
  const pendiente = pendientes.get(clave(m))
  if (!pendiente) return false

  const audio = m.mtype === 'audioMessage' ? m : m.quoted?.mtype === 'audioMessage' ? m.quoted : null
  if (!audio) return false

  clearTimeout(pendiente.timer)
  pendientes.delete(clave(m))

  await m.react(global.reacciones?.espera ?? '⏳')
  try {
    const unido = await enviarStickerAudio(conn, m.chat, pendiente.webp, await audio.download(), { animado: pendiente.animado, quoted: m })
    if (!unido) await m.reply(avisoSeparado)
    await m.react(global.reacciones?.listo ?? '✅')
  } catch (e) {
    console.error('❌ stickeraudio:', e.message)
    await m.react(global.reacciones?.error ?? '❌')
    await m.reply(global.messages.error)
  }
  return true
}

handler.command = ['stickeraudio', 'sa', 'stickersonido']

export default handler
