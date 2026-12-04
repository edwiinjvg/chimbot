import sharp from 'sharp'
import { webpToPng } from '../lib/sticker.js'

let handler = async (m, { conn, usedPrefix }) => {
  const q = m.quoted?.mtype === 'stickerMessage' ? m.quoted : m.mtype === 'stickerMessage' ? m : null
  if (!q) {
    await m.reply('_Responde a un sticker para convertirlo en una imágen._ 🖼️')
    return false
  }

  const webp = await q.download()
  const { pages = 1 } = await sharp(webp, { animated: true }).metadata()
  if (pages > 1) {
    await m.reply(`_Ese sticker tiene movimiento, usa *${usedPrefix}tomp4* para convertirlo en video._ 🎥`)
    return false
  }

  const png = await webpToPng(webp)
  await conn.sendMessage(m.chat, { image: png }, { quoted: m })
}

handler.command = ['toimg', 'tojpg', 'toimage', 'jpg']

export default handler
