import { mandarAlOwner, avisoParaOwner, formatTime } from '../../lib/simple.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    await m.reply(`- _Escribe *${usedPrefix + command} <mensaje>* para reportarle un error a mi creador._\n- _Cuéntale qué comando usaste y qué pasó._ 🐞`)
    return false
  }

  const enviado = await mandarAlOwner(conn, avisoParaOwner(conn, m, '  🐞 *「 REPORTE DE BUG 」* 🐞', text))
  if (!enviado) {
    await m.reply('_No pude mandarle tu reporte a mi creador, inténtalo más tarde._ 😿')
    return false
  }
  return m.reply('_¡Gracias! Tu reporte le llegó a mi creador._ 🐞')
}

handler.command = ['bug', 'reportar', 'reporte', 'report']
handler.allowPrivate = true
handler.exp = 0
handler.cooldown = {
  key: 'lastBug',
  time: 120_000,
  message: ms => `_Espera *${formatTime(ms)}* para mandar otro reporte._ ⏳`
}

export default handler
