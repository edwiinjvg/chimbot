import { getJson } from '../lib/helpers/http.js'

const pickRandom = list => list[Math.floor(Math.random() * list.length)]

const JSON_BASE = 'https://raw.githubusercontent.com/davidprospero123/api-anime/main/BOT-JSON'

let handler = async (m, { conn, command }) => {
  try {
    // ======================
    // MEME
    // ======================
    if (['meme', 'momo'].includes(command)) {
      const res = await getJson('https://g-mini-ia.vercel.app/api/meme')
      if (!res.url) {
        return conn.sendMessage(m.chat, { text: '_No se pudo obtener el meme._' }, { quoted: m })
      }
      return conn.sendMessage(m.chat, { image: { url: res.url } }, { quoted: m })
    }

    // ======================
    // CRISTIANO RONALDO
    // ======================
    if (['cristiano', 'ronaldo', 'cr7'].includes(command)) {
      const lista = await getJson(`${JSON_BASE}/CristianoRonaldo.json`)
      return conn.sendMessage(m.chat, { image: { url: pickRandom(lista) } }, { quoted: m })
    }

    // ======================
    // MESSI
    // ======================
    const lista = await getJson(`${JSON_BASE}/Messi.json`)
    return conn.sendMessage(m.chat, { image: { url: pickRandom(lista) }, caption: '🐐' }, { quoted: m })
  } catch (e) {
    console.error(e)
    return m.reply(global.messages.error)
  }
}

handler.help = ['meme', 'cr7', 'messi']
handler.tags = ['diversion']
handler.command = ['meme', 'momo', 'cristiano', 'ronaldo', 'cr7', 'messi']

export default handler
