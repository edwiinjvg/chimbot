import { createSticker, autorSticker, maxSegundos, esAnimado } from '../../lib/sticker.js'

const isMedia = x => x && /^(image|video)\//.test(x.mimetype || '')

let handler = async (m, { conn, user, usedPrefix, command }) => {
  const src = isMedia(m) ? m : isMedia(m.quoted) ? m.quoted : null

  if (!src) {
    await m.reply(`_Responde o manda una *foto* o *video* con *${usedPrefix + command}* para crear un sticker._ 🧩`)
    return false
  }

  const isVideo = src.mimetype.startsWith('video/')

  if (isVideo && (src.msg?.seconds || 0) > maxSegundos) {
    await m.reply(`_El video no puede superar los *${maxSegundos}* segundos._ ⏱️`)
    return false
  }

  if (isVideo) await m.espera()

  try {
    const sticker = await createSticker(await src.download(), { isVideo, ...autorSticker(m, user) })
    await conn.sendMessage(m.chat, { sticker, isAnimated: esAnimado(sticker) }, { quoted: m })
  } catch (e) {
    console.error('❌ Error creando sticker:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e)
    await m.reply(`_Error creando el sticker._`)
    return false
  }
}

handler.command = /^(s|sticker|stiker)$/i

export default handler
