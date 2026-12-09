import { getJson } from '../../lib/helpers/http.js'

const jsonBase = 'https://raw.githubusercontent.com/davidprospero123/api-anime/main/BOT-JSON'
const pickRandom = list => list[Math.floor(Math.random() * list.length)]

let handler = async (m, { conn, command }) => {
  const esMessi = command === 'messi'
  await m.espera()
  try {
    const lista = await getJson(`${jsonBase}/${esMessi ? 'Messi' : 'CristianoRonaldo'}.json`)
    return conn.sendMessage(m.chat, { image: { url: pickRandom(lista) }, ...(esMessi && { caption: '🐐' }) }, { quoted: m })
  } catch (e) {
    console.error('❌ futbol:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['cristiano', 'ronaldo', 'cr7', 'messi']

export default handler
