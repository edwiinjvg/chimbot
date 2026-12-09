import sharp from 'sharp'
import { webpToPng } from '../../lib/sticker.js'

let handler = async (m, { conn, usedPrefix, command }) => {
  const q = m.quoted?.mtype === 'stickerMessage' ? m.quoted : m.mtype === 'stickerMessage' ? m : null
  if (!q) {
    await m.reply(`_Responde a un sticker con *${usedPrefix + command}* para convertirlo en una imagen._ 🖼️`)
    return false
  }

  const webp = await q.download()
  const { pages = 1 } = await sharp(webp, { animated: true }).metadata()
  if (pages > 1) {
    await m.reply(`_Ese sticker tiene movimiento, escribe *${usedPrefix}tomp4* para convertirlo en video._ 🎥`)
    return false
  }

  const png = await webpToPng(webp)
  await conn.sendMessage(m.chat, { image: png }, { quoted: m })
}

handler.command = ['toimg', 'tojpg', 'toimage', 'jpg']

export default handler
