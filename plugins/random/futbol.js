import { getJson } from '../../lib/helpers/http.js'
import { imagenConBotones } from '../../lib/helpers/media.js'

const jsonBase = 'https://raw.githubusercontent.com/davidprospero123/api-anime/main/BOT-JSON'
const pickRandom = list => list[Math.floor(Math.random() * list.length)]

let handler = async (m, { conn, usedPrefix, command }) => {
  const esMessi = command === 'messi'
  await m.espera()
  try {
    const lista = await getJson(`${jsonBase}/${esMessi ? 'Messi' : 'CristianoRonaldo'}.json`)
    let error
    for (let i = 0; i < 3; i++) {
      try {
        return await imagenConBotones(conn, m.chat, { url: pickRandom(lista) }, '', [['🔁 𝘚𝘐𝘎𝘜𝘐𝘌𝘕𝘛𝘌 🔁', usedPrefix + command]], m)
      } catch (e) {
        error = e
      }
    }
    throw error
  } catch (e) {
    console.error('❌ futbol:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['cristiano', 'ronaldo', 'cr7', 'messi']

export default handler
