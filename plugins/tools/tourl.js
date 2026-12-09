import { subirArchivo, getText, lolhuman, hayLolhuman } from '../../lib/helpers/http.js'

const maxMb = 100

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
    await m.reply(`_Manda o responde a una imagen o video con *${usedPrefix + command}* para convertirlo en link._ 🔗`)
    return false
  }

  await m.espera()
  const buffer = await src.download()
  if (buffer.length > maxMb * 1024 * 1024) {
    await m.reply(`_El archivo no puede pesar más de *${maxMb} MB*._ 📦`)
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

async function acortar(m, texto, usedPrefix, command) {
  const link = leerLink(texto)
  if (!link) {
    await m.reply(`_Escribe un link con *${usedPrefix + command}* para acortarlo._ 🔗`)
    return false
  }
  await m.espera('🔗')
  let corto = await getText(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(link)}`, { timeout: 15_000 }).then(t => t.trim()).catch(() => '')
  if (!/^https?:\/\//.test(corto) && hayLolhuman()) corto = await lolhuman('shortlink', { url: link }).catch(() => '')
  if (!/^https?:\/\//.test(corto)) throw new Error('no se pudo acortar')
  await m.reply(`- _*Link corto:*_ ${corto} 🔗`)
}

let handler = async (m, { text, usedPrefix, command }) => {
  try {
    if (['acortar', 'short', 'acortador'].includes(command)) return await acortar(m, text, usedPrefix, command)
    return await aUrl(m, usedPrefix, command)
  } catch (e) {
    console.error(`❌ ${command}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(tourl|tolink|url|acortar|short|acortador)$/i

export default handler
