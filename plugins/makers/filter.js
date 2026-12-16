import { readData } from '../../lib/simple.js'
import { lolhumanFile } from '../../lib/helpers/http.js'
import { photoBuffer, asFile, noPhoto } from '../../lib/helpers/media.js'
import { coinPrices } from '../../lib/economy.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const filtros = readData('effects/filters')
  const nombre = (text || '').trim().toLowerCase().split(/\s+/)[0]
  if (!filtros.includes(nombre)) {
    await m.reply(`_Responde a una *foto* con *${usedPrefix + command} <nombre>* para ponerle un filtro, por ejemplo: *${usedPrefix + command} clarendon*._ 🎨`)
    return false
  }

  await m.espera('🎞️')
  try {
    const png = await photoBuffer(conn, m, m.sender, false, 1024)
    if (!png) return noPhoto(conn, m, m.sender, usedPrefix, command)
    const image = await lolhumanFile(`filter/${nombre}`, {}, { archivos: { img: asFile(png) } })
    await conn.sendMessage(m.chat, { image, caption: m.withCharge() }, { quoted: m })
  } catch (e) {
    console.error('❌ filtro:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['filter', 'filtro', 'filtros']
handler.coins = (m, { text }) => readData('effects/filters').includes((text || '').trim().toLowerCase().split(/\s+/)[0]) ? coinPrices.filtro : 0

export default handler
