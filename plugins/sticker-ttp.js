import { textToSticker } from '../lib/sticker.js'

const maxCaracteres = 100

// Texto a sticker: .ttp (texto blanco) y .attp (texto que cambia de color).
let handler = async (m, { conn, text, usedPrefix, command }) => {
  const texto = (text || m.quoted?.text || '').trim()

  if (!texto) {
    await m.reply(`_Escribe el texto para el sticker o responde a un mensaje._\n_Ejemplo: *${usedPrefix + command} Hola grupo*_`)
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede pasar de *${maxCaracteres}* caracteres._`)
    return false
  }

  try {
    const sticker = await textToSticker(texto, { animado: command.startsWith('attp') })
    await conn.sendMessage(m.chat, { sticker }, { quoted: m })
  } catch (e) {
    console.error('❌ ttp:', e)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(ttp|attp)$/i

export default handler
