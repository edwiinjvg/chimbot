import sharp from 'sharp'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const QRCode = require('qrcode-terminal/vendor/QRCode')
const QRErrorCorrectLevel = require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel')

const maxQr = 1000
const borde = 4

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const contenido = (text || m.quoted?.text || '').trim()
  if (!contenido) {
    await m.reply(`_Escribe un texto o link con *${usedPrefix + command}* para convertirlo en QR._ 🔳`)
    return false
  }
  if (contenido.length > maxQr) {
    await m.reply(`_El texto no puede superar los *${maxQr}* caracteres._ 🔠`)
    return false
  }

  try {
    const qr = new QRCode(-1, QRErrorCorrectLevel.M)
    qr.addData(Buffer.from(contenido, 'utf8').toString('latin1'))
    qr.make()
    const n = qr.getModuleCount()
    const lado = n + borde * 2
    let cuadros = ''
    for (let fila = 0; fila < n; fila++) {
      for (let col = 0; col < n; col++) if (qr.isDark(fila, col)) cuadros += `<rect x="${col + borde}" y="${fila + borde}" width="1" height="1"/>`
    }
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="800" height="800" shape-rendering="crispEdges"><rect width="${lado}" height="${lado}" fill="#ffffff"/><g fill="#000000">${cuadros}</g></svg>`)
    const image = await sharp(svg).png().toBuffer()
    await conn.sendMessage(m.chat, { image }, { quoted: m })
  } catch (e) {
    console.error('❌ qr:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['qr', 'qrcode', 'codigoqr']

export default handler
