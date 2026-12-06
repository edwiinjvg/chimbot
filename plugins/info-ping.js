import fs from 'fs'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

const instagram = 'https://www.instagram.com/edwinnjvg'
const imagen = fileURLToPath(new URL('../storage/img/menu.jpg', import.meta.url))
let miniatura

const tarjeta = () => ({
  'matched-text': instagram,
  'canonical-url': instagram,
  title: global.config.bot.name.trim(),
  description: 'Sígueme en Instagram 📸',
  jpegThumbnail: miniatura
})

const handler = async (m, { conn, args }) => {
  const enviado = Number(m.messageTimestamp) * 1000
  const ms = Math.max(0, Date.now() - (enviado || Date.now()))
  const pong = `_¡Pong! Respondí en *${ms}* ms._ 🏓`
  miniatura ??= fs.existsSync(imagen) ? await sharp(imagen).resize(200).jpeg({ quality: 75 }).toBuffer() : undefined

  const variantes = {
    1: {
      text: `${pong}\n_Prueba 1: tarjeta sin imagen._`,
      contextInfo: { externalAdReply: { title: global.config.bot.name.trim(), body: 'Sígueme en Instagram 📸', sourceUrl: instagram } }
    },
    2: { text: `${pong}\n_Prueba 2: vista previa normal._\n${instagram}`, linkPreview: tarjeta() },
    3: { text: `${pong}\n_Prueba 3: vista previa sin el link escrito._`, linkPreview: tarjeta() }
  }
  return conn.sendMessage(m.chat, variantes[args[0]] ?? { text: pong }, { quoted: m })
}

handler.command = ['ping', 'p']
handler.allowPrivate = true
handler.exp = 0

export default handler
