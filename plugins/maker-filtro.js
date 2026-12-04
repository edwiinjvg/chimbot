import { leerDatos } from '../lib/simple.js'
import { lolhumanArchivo } from '../lib/helpers/http.js'
import { caja, listaEnFilas } from '../lib/helpers/caja.js'
import { bufferFoto, comoArchivo, sinFoto } from '../lib/helpers/media.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const filtros = leerDatos('filtros')
  const nombre = (text || '').trim().toLowerCase().split(/\s+/)[0]
  if (!filtros.includes(nombre)) {
    await m.reply(`${caja(' 🎞️ *「 FILTROS 」* 🎞️', listaEnFilas(filtros, 4), 18)}\n- _Escribe *${usedPrefix}filtro <nombre>* respondiendo a una foto, por ejemplo: *${usedPrefix}filtro clarendon*_`)
    return false
  }

  await m.espera('🎞️')
  try {
    const png = await bufferFoto(conn, m, m.sender, false, 1024)
    if (!png) return sinFoto(conn, m, m.sender, usedPrefix, command)
    const image = await lolhumanArchivo(`filter/${nombre}`, {}, { archivos: { img: comoArchivo(png) } })
    await conn.sendMessage(m.chat, { image }, { quoted: m })
  } catch (e) {
    console.error('❌ filtro:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['filtro', 'filtros']

export default handler
