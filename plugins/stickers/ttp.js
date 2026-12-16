import { textToSticker, bratSticker, stickerAuthor } from '../../lib/sticker.js'

const maxCaracteres = 100

let handler = async (m, { conn, text, usedPrefix, command, user }) => {
  const texto = (text || m.quoted?.text || '').trim()

  if (!texto) {
    await m.reply(command === 'brat'
      ? `_Responde a un mensaje o escribe un texto con *${usedPrefix + command}* para crear un sticker de texto con efecto Brat._ 🧩`
      : `_Responde a un mensaje o escribe un texto con *${usedPrefix + command}* para crear un sticker de texto._ 🧩`)
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede superar los *${maxCaracteres}* caracteres._ 🔠`)
    return false
  }

  try {
    const sticker = command === 'brat'
      ? await bratSticker(texto, stickerAuthor(m, user))
      : await textToSticker(texto, { animado: command.startsWith('attp'), ...stickerAuthor(m, user) })
    await conn.sendMessage(m.chat, { sticker }, { quoted: m })
  } catch (e) {
    console.error('❌ ttp:', e)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(ttp|attp|brat)$/i

export default handler
