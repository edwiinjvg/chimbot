import { getJson } from '../../lib/helpers/http.js'
import { hacerMeme } from '../../lib/sticker.js'

const maxCaracteres = 120
const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

async function memePropio(m, conn, texto, usedPrefix, command) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : null
  const [arriba = '', abajo = ''] = texto.split('|').map(t => t.trim())
  if (!src || (!arriba && !abajo)) {
    await m.reply(`_Responde a una *foto o sticker* con *${usedPrefix + command} <arriba> | <abajo>* para crear un meme._ 🖼️`)
    return false
  }
  if (arriba.length + abajo.length > maxCaracteres) {
    await m.reply(`_El texto no puede superar los *${maxCaracteres}* caracteres._ 🔠`)
    return false
  }
  await m.espera()
  return conn.sendMessage(m.chat, { image: await hacerMeme(await src.download(), arriba, abajo) }, { quoted: m })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const texto = (text || '').trim()
  try {
    if (texto) return await memePropio(m, conn, texto, usedPrefix, command)
    await m.espera()
    const url = (await getJson('https://g-mini-ia.vercel.app/api/meme'))?.url
    if (!url) {
      await m.reply('_No pude conseguir un meme, inténtalo de nuevo._ 🔄')
      return false
    }
    return conn.sendMessage(m.chat, { image: { url } }, { quoted: m })
  } catch (e) {
    console.error('❌ meme:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['meme', 'momo']

export default handler
