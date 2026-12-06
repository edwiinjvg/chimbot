import fs from 'fs'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

const instagram = 'https://www.instagram.com/edwinnjvg'
const imagen = fileURLToPath(new URL('../storage/img/menu.jpg', import.meta.url))
let miniatura

const handler = async (m, { conn }) => {
  const enviado = Number(m.messageTimestamp) * 1000
  const ms = Math.max(0, Date.now() - (enviado || Date.now()))
  miniatura ??= fs.existsSync(imagen) ? await sharp(imagen).resize(300).jpeg({ quality: 80 }).toBuffer() : undefined
  return conn.sendMessage(m.chat, {
    text: `_¡Pong! Respondí en *${ms}* ms._ 🏓`,
    contextInfo: {
      externalAdReply: {
        title: global.config.bot.name.trim(),
        body: 'Sígueme en Instagram 📸',
        thumbnail: miniatura,
        sourceUrl: instagram,
        mediaType: 1,
        renderLargerThumbnail: false
      }
    }
  }, { quoted: m })
}

handler.command = ['ping', 'p']
handler.allowPrivate = true
handler.exp = 0

export default handler
