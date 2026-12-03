import { textToSticker, bratSticker, autorSticker } from '../lib/sticker.js'

const maxCaracteres = 100

let handler = async (m, { conn, text, usedPrefix, command, user }) => {
  const texto = (text || m.quoted?.text || '').trim()

  if (!texto) {
    await m.reply(command === 'brat'
      ? '_Escribe el texto para el sticker o responde a un mensaje._'
      : `_Escribe el texto para el sticker o responde a un mensaje._\n_Ejemplo: *${usedPrefix + command} Hola grupo*_`)
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede pasar de *${maxCaracteres}* caracteres._`)
    return false
  }

  try {
    const sticker = command === 'brat'
      ? await bratSticker(texto, autorSticker(m, user))
      : await textToSticker(texto, { animado: command.startsWith('attp'), ...autorSticker(m, user) })
    await conn.sendMessage(m.chat, { sticker }, { quoted: m })
  } catch (e) {
    console.error('❌ ttp:', e)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(ttp|attp|brat)$/i

export default handler
