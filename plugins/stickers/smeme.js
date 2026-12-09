import { hacerMeme, createSticker, autorSticker } from '../../lib/sticker.js'

const maxCaracteres = 120
const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

let handler = async (m, { conn, text, user, usedPrefix, command }) => {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : null
  const [arriba = '', abajo = ''] = (text || '').split('|').map(t => t.trim())
  if (!src || (!arriba && !abajo)) {
    await m.reply(`_Responde o manda una *foto* o *sticker* con *${usedPrefix + command} <arriba> | <abajo>* para crear un sticker meme._ 🧩`)
    return false
  }
  if (arriba.length + abajo.length > maxCaracteres) {
    await m.reply(`_El texto no puede superar los *${maxCaracteres}* caracteres._ 🔠`)
    return false
  }

  await m.espera()
  try {
    const sticker = await createSticker(await hacerMeme(await src.download(), arriba, abajo), autorSticker(m, user))
    return conn.sendMessage(m.chat, { sticker }, { quoted: m })
  } catch (e) {
    console.error('❌ smeme:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['smeme']

export default handler