import { leerDatos } from '../../lib/simple.js'
import { lolhumanArchivo } from '../../lib/helpers/http.js'
import { bufferFoto, comoArchivo, sinFoto } from '../../lib/helpers/media.js'
import { preciosMonedas } from '../../lib/economy.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const filtros = leerDatos('effects/filters')
  const nombre = (text || '').trim().toLowerCase().split(/\s+/)[0]
  if (!filtros.includes(nombre)) {
    await m.reply(`_Responde a una *foto* con *${usedPrefix + command} <nombre>* para ponerle un filtro, por ejemplo: *${usedPrefix + command} clarendon*._ 🎨`)
    return false
  }

  await m.espera('🎞️')
  try {
    const png = await bufferFoto(conn, m, m.sender, false, 1024)
    if (!png) return sinFoto(conn, m, m.sender, usedPrefix, command)
    const image = await lolhumanArchivo(`filter/${nombre}`, {}, { archivos: { img: comoArchivo(png) } })
    await conn.sendMessage(m.chat, { image, caption: m.conCobro() }, { quoted: m })
  } catch (e) {
    console.error('❌ filtro:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['filter', 'filtro', 'filtros']
handler.coins = (m, { text }) => leerDatos('effects/filters').includes((text || '').trim().toLowerCase().split(/\s+/)[0]) ? preciosMonedas.filtro : 0

export default handler
