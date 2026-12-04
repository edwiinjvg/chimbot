import { leerDatos } from '../lib/simple.js'
import { lolhumanArchivo } from '../lib/helpers/http.js'
import { caja, listaEnFilas } from '../lib/helpers/caja.js'

const maxLogo = 40

let handler = async (m, { conn, text, usedPrefix }) => {
  const logos = leerDatos('logos', {})
  const [estilo, ...resto] = (text || '').trim().split(/\s+/)
  const ruta = logos[(estilo || '').toLowerCase()]
  const escrito = resto.join(' ').trim()
  if (!ruta || !escrito) {
    const lista = caja(' 🔠 *「 LOGOS 」* 🔠', listaEnFilas(Object.keys(logos), 3), 18)
    await m.reply(`${lista}\n- _Escribe *${usedPrefix}logo <estilo> <texto>*, por ejemplo: *${usedPrefix}logo neon ChimBot*_\n- _En *glitch*, *marvel*, *avengers*, *espacio*, *acero* y *lobo* puedes separar dos textos con *|*._`)
    return false
  }
  if (escrito.length > maxLogo) {
    await m.reply(`_El texto no puede superar los *${maxLogo}* caracteres._ 🔠`)
    return false
  }

  await m.espera('🔠')
  try {
    const [uno, dos] = escrito.split('|').map(t => t.trim())
    const params = ruta.startsWith('textprome2/')
      ? { text1: uno || escrito, text2: dos || uno.split(' ').slice(1).join(' ') || ' ' }
      : { text: escrito.replace(/\s*\|\s*/g, ' ') }
    const image = await lolhumanArchivo(ruta, params, { timeout: 60_000 })
    await conn.sendMessage(m.chat, { image }, { quoted: m })
  } catch (e) {
    console.error('❌ logo:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['logo', 'logos']

export default handler
