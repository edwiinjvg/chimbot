import { subirArchivo } from '../lib/helpers/upload.js'

const maxMb = 100

// Extensión del archivo según su tipo
const extensiones = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a'
}
const esMedia = x => x && /^(image|video|audio)\//.test(x.mimetype || '')

// Convierte una imagen (o video, sticker, audio) en un link: .tourl respondiendo al archivo o con él
let handler = async (m, { usedPrefix, command }) => {
  const src = esMedia(m) ? m : esMedia(m.quoted) ? m.quoted : null
  if (!src) {
    await m.reply(`_Responde a una imagen (o mándala con *${usedPrefix + command}*) para convertirla en un link._`)
    return false
  }

  try {
    await m.react('⌛')
    const buffer = await src.download()
    if (buffer.length > maxMb * 1024 * 1024) {
      await m.react('❌')
      return m.reply(`_El archivo pesa más de *${maxMb} MB*._`)
    }

    const mime = src.mimetype.split(';')[0]
    const { url, temporal } = await subirArchivo(buffer, `archivo.${extensiones[mime] ?? mime.split('/')[1] ?? 'bin'}`, mime)

    const kb = buffer.length / 1024
    const tamaño = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.ceil(kb)} KB`
    await m.reply(
      // El link va fuera de las _cursivas_ para que WhatsApp no le pegue el "_" al final
      `- _*Link:*_ ${url} 🔗\n- _*Tamaño:* ${tamaño}_ 📦` +
      (temporal ? '\n- _Este link dura *3 horas*._ ⏳' : '')
    )
    await m.react('✅')
  } catch (e) {
    console.error('❌ tourl:', e.message)
    await m.react('❌')
    await m.reply(global.messages.error)
  }
}

handler.help = ['tourl']
handler.tags = ['herramientas']
handler.command = /^(tourl|url|upload)$/i

export default handler
