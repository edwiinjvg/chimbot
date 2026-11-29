import { webpToPng } from '../lib/sticker.js'

let handler = async (m, { conn }) => {
  const q = m.quoted?.mtype === 'stickerMessage' ? m.quoted : m.mtype === 'stickerMessage' ? m : null
  if (!q) {
    await m.reply('_Responde a un sticker para convertirlo en una imágen._')
    return false
  }

  const png = await webpToPng(await q.download())
  await conn.sendMessage(m.chat, { image: png }, { quoted: m })
}

handler.help = ['toimg']
handler.tags = ['stickers']
handler.command = ['toimg', 'img', 'jpg']
handler.registered = true

export default handler
