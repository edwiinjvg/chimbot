import sharp from 'sharp'
import { createRequire } from 'module'
import { subirArchivo, getText, lolhuman, lolhumanArchivo, hayLolhuman } from '../lib/helpers/http.js'

const require = createRequire(import.meta.url)
const QRCode = require('qrcode-terminal/vendor/QRCode')
const QRErrorCorrectLevel = require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel')

const maxMb = 100
const maxQr = 1000

const extensiones = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a'
}
const esMedia = x => x && /^(image|video|audio)\//.test(x.mimetype || '')
const leerLink = texto => {
  const link = (texto || '').match(/(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?/i)?.[0]
  return link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : null
}

async function aUrl(m, usedPrefix, command) {
  const src = esMedia(m) ? m : esMedia(m.quoted) ? m.quoted : null
  if (!src) {
    await m.reply(`_Responde a una imagen (o mándala con *${usedPrefix + command}*) para convertirla en un link._`)
    return false
  }

  await m.espera()
  const buffer = await src.download()
  if (buffer.length > maxMb * 1024 * 1024) {
    await m.reply(`_El archivo pesa más de *${maxMb} MB*._`)
    return false
  }

  const mime = src.mimetype.split(';')[0]
  const { url, temporal } = await subirArchivo(buffer, `archivo.${extensiones[mime] ?? mime.split('/')[1] ?? 'bin'}`, mime)

  const kb = buffer.length / 1024
  const tamaño = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.ceil(kb)} KB`
  await m.reply(
    `- _*Link:*_ ${url} 🔗\n- _*Tamaño:* ${tamaño}_ 📦` +
    (temporal ? '\n- _Este link dura *3 horas*._ ⏳' : '')
  )
}

async function captura(conn, m, texto, usedPrefix, command) {
  const link = leerLink(texto)
  if (!link) {
    await m.reply(`_Escribe el link de la página, por ejemplo: *${usedPrefix + command} google.com*_ 🖥️`)
    return false
  }
  if (!hayLolhuman()) {
    await m.reply('_Este comando todavía no está configurado._')
    return false
  }
  await m.espera('🖥️')
  const image = await lolhumanArchivo('ssweb', { url: link }, { timeout: 60_000 })
  await conn.sendMessage(m.chat, { image, caption: `_${link}_ 🖥️` }, { quoted: m })
}

async function acortar(m, texto, usedPrefix, command) {
  const link = leerLink(texto)
  if (!link) {
    await m.reply(`_Escribe el link que quieres acortar, por ejemplo: *${usedPrefix + command} https://github.com*_ 🔗`)
    return false
  }
  await m.espera('🔗')
  let corto = await getText(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(link)}`, { timeout: 15_000 }).then(t => t.trim()).catch(() => '')
  if (!/^https?:\/\//.test(corto) && hayLolhuman()) corto = await lolhuman('shortlink', { url: link }).catch(() => '')
  if (!/^https?:\/\//.test(corto)) throw new Error('no se pudo acortar')
  await m.reply(`- _*Link corto:*_ ${corto} 🔗`)
}

async function codigoQr(conn, m, texto, usedPrefix, command) {
  const contenido = (texto || m.quoted?.text || '').trim()
  if (!contenido) {
    await m.reply(`_Escribe el texto o link para el QR, por ejemplo: *${usedPrefix + command} https://github.com*_ 🔳`)
    return false
  }
  if (contenido.length > maxQr) {
    await m.reply(`_El texto no puede pasar de *${maxQr}* caracteres._`)
    return false
  }
  const qr = new QRCode(-1, QRErrorCorrectLevel.M)
  qr.addData(Buffer.from(contenido, 'utf8').toString('latin1'))
  qr.make()
  const n = qr.getModuleCount()
  const borde = 4
  const lado = n + borde * 2
  let cuadros = ''
  for (let fila = 0; fila < n; fila++) {
    for (let col = 0; col < n; col++) if (qr.isDark(fila, col)) cuadros += `<rect x="${col + borde}" y="${fila + borde}" width="1" height="1"/>`
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="800" height="800" shape-rendering="crispEdges"><rect width="${lado}" height="${lado}" fill="#ffffff"/><g fill="#000000">${cuadros}</g></svg>`)
  const image = await sharp(svg).png().toBuffer()
  await conn.sendMessage(m.chat, { image, caption: '_Tu código QR_ 🔳' }, { quoted: m })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  try {
    if (['ssweb', 'captura', 'screenshot'].includes(command)) return await captura(conn, m, text, usedPrefix, command)
    if (['acortar', 'short', 'acortador'].includes(command)) return await acortar(m, text, usedPrefix, command)
    if (['qr', 'qrcode', 'codigoqr'].includes(command)) return await codigoQr(conn, m, text, usedPrefix, command)
    return await aUrl(m, usedPrefix, command)
  } catch (e) {
    console.error(`❌ ${command}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(tourl|tolink|url|ssweb|captura|screenshot|acortar|short|acortador|qr|qrcode|codigoqr)$/i

export default handler
