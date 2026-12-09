import { mandarAlOwner, avisoParaOwner, formatTime } from '../../lib/simple.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    await m.reply(`- _Escribe *${usedPrefix + command} <mensaje>* para mandarle una idea a mi creador._\n- _Puede ser un comando nuevo, un juego o algo que te gustaría cambiar._ 💡`)
    return false
  }

  const enviado = await mandarAlOwner(conn, avisoParaOwner(conn, m, '  💡 *「 SUGERENCIA 」* 💡', text))
  if (!enviado) {
    await m.reply('_No pude mandarle tu sugerencia a mi creador, inténtalo más tarde._ 😿')
    return false
  }
  return m.reply('_¡Gracias! Tu sugerencia le llegó a mi creador._ 💡')
}

handler.command = ['sugerencia', 'sugerencias', 'sugerir', 'suggest']
handler.allowPrivate = true
handler.exp = 0
handler.cooldown = {
  key: 'lastSugerencia',
  time: 120_000,
  message: ms => `_Espera *${formatTime(ms)}* para mandar otra sugerencia._ ⏳`
}

export default handler
