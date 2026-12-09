import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { imagenConBotones } from '../../lib/helpers/media.js'

const intentos = 3

let handler = async (m, { conn, usedPrefix, command }) => {
  const jugador = command === 'messi' ? 'messi' : 'cr7'
  const lista = leerDatos('random/futbol', {})[jugador] || []
  if (!lista.length) return m.reply(global.messages.error)
  await m.espera()
  for (let i = 0; i < intentos; i++) {
    const url = elegirSinRepetir(`futbol:${jugador}:${m.chat}`, lista)
    try {
      return await imagenConBotones(conn, m.chat, { url }, '', [['🔁 𝘚𝘐𝘎𝘜𝘐𝘌𝘕𝘛𝘌 🔁', usedPrefix + command]], m)
    } catch (e) {
      console.error(`❌ futbol ${jugador}: link caído ${url} (${e.message})`)
    }
  }
  await m.reply('_No pude mandar la imagen, inténtalo de nuevo._ 🔄')
  return false
}

handler.command = ['cristiano', 'ronaldo', 'cr7', 'messi']

export default handler
