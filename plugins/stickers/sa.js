import { createSticker, autorSticker, enviarStickerAudio, tieneSonido, maxSegundos, maxBytesConAudio } from '../../lib/sticker.js'

const tiempoEspera = 60 * 1000
const pendientes = new Map()

const clave = m => `${m.chat}|${m.sender}`
const esMedia = x => x && (x.mtype === 'stickerMessage' || /^(image|video)\//.test(x.mimetype || ''))

const avisoFallo = `_No pude hacer el sticker con sonido, inténtalo de nuevo._ 🔇`

let handler = async (m, { conn, usedPrefix, command, user }) => {
  const src = esMedia(m) ? m : esMedia(m.quoted) ? m.quoted : null
  if (!src) {
    await m.reply([
      `- _Responde o manda una *foto*, *video* o *sticker* con *${usedPrefix + command}*._ 🔊`,
      '- _Si el video tiene sonido, el sticker usa ese mismo sonido._',
      `- _Si no, después mandas un *audio* o *nota de voz* (máx. ${maxSegundos} s)._`
    ].join('\n'))
    return false
  }

  const esVideo = src.mimetype.startsWith('video/')
  if (esVideo && (src.msg?.seconds || 0) > maxSegundos) {
    await m.reply(`_El video no puede superar los *${maxSegundos}* segundos._ ⏱️`)
    return false
  }

  await m.espera()
  const buffer = await src.download()
  const esSticker = src.mtype === 'stickerMessage'
  const webp = esSticker && buffer.length <= maxBytesConAudio ? buffer : await createSticker(buffer, { isVideo: esVideo, maxBytes: maxBytesConAudio, cuadrado: true, ...autorSticker(m, user) })
  const animado = esSticker ? !!src.msg?.isAnimated : esVideo

  if (esVideo && !src.msg?.gifPlayback && await tieneSonido(buffer)) {
    try {
      await enviarStickerAudio(conn, m.chat, webp, buffer, { animado, quoted: m })
    } catch (e) {
      console.error('❌ stickeraudio:', e.message)
      await m.reply(avisoFallo)
      return false
    }
    return
  }

  clearTimeout(pendientes.get(clave(m))?.timer)
  const timer = setTimeout(() => pendientes.delete(clave(m)), tiempoEspera)
  pendientes.set(clave(m), { webp, animado, timer })

  await m.reply(`_Ahora manda un *audio o nota de voz* (máx. ${maxSegundos} s). Tienes 1 minuto._ 🎙️`)
}

handler.before = async (m, { conn }) => {
  const pendiente = pendientes.get(clave(m))
  if (!pendiente) return false

  const audio = m.mtype === 'audioMessage' ? m : m.quoted?.mtype === 'audioMessage' ? m.quoted : null
  if (!audio) return false

  clearTimeout(pendiente.timer)
  pendientes.delete(clave(m))

  await m.react(global.reacciones?.wait ?? '⏳')
  try {
    await enviarStickerAudio(conn, m.chat, pendiente.webp, await audio.download(), { animado: pendiente.animado, quoted: m })
    await m.react(global.reacciones?.success ?? '✅')
  } catch (e) {
    console.error('❌ stickeraudio:', e.message)
    await m.react(global.reacciones?.error ?? '❌')
    await m.reply(avisoFallo)
  }
  return true
}

handler.command = ['stickeraudio', 'sa', 'stickersonido']

export default handler