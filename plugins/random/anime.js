import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { imagenConBotones } from '../../lib/helpers/media.js'

const intentos = 3

const personajes = () => {
  const datos = leerDatos('random/anime', {})
  return Object.fromEntries(Object.entries(datos).filter(([, p]) => p?.imagenes?.length))
}

let handler = async (m, { conn, usedPrefix, command }) => {
  const personaje = personajes()[command]
  if (!personaje) return false
  await m.espera()
  for (let i = 0; i < intentos; i++) {
    const url = elegirSinRepetir(`anime:${command}:${m.chat}`, personaje.imagenes)
    try {
      return await imagenConBotones(conn, m.chat, { url }, `_*${personaje.nombre}*_ · _${personaje.anime}_`, [['🔁 𝘚𝘐𝘎𝘜𝘐𝘌𝘕𝘛𝘌 🔁', usedPrefix + command]], m)
    } catch (e) {
      console.error(`❌ anime ${command}: link caído ${url} (${e.message})`)
    }
  }
  await m.reply('_No pude mandar la imagen, inténtalo de nuevo._ 🔄')
  return false
}

Object.defineProperty(handler, 'command', { get: () => Object.keys(personajes()), enumerable: true })

export default handler
