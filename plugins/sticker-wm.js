import { addExif } from '../lib/sticker.js'

// Cambia el nombre del pack y el autor de un sticker: .wm pack | autor
let handler = async (m, { conn, text }) => {
  const q = m.quoted?.mtype === 'stickerMessage' ? m.quoted : m.mtype === 'stickerMessage' ? m : null
  if (!q) {
    await m.reply('_Responde a un sticker para cambiar el wm._')
    return false
  }

  let [packname, author] = text.split('|').map(v => v.trim())
  if (!packname) packname = global.sticker.packname
  if (!author) author = global.sticker.author

  const sticker = addExif(await q.download(), packname, author)
  await conn.sendMessage(m.chat, { sticker }, { quoted: m })
}

handler.help = ['wm <pack> | <autor>']
handler.tags = ['stickers']
handler.command = ['wm', 'take', 'robarsticker']

export default handler
