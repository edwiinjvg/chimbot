import { leerDatos } from '../../lib/simple.js'
import { lolhumanArchivo } from '../../lib/helpers/http.js'
import { preciosMonedas } from '../../lib/economy.js'

const maxLogo = 40

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const logos = leerDatos('effects/logos', {})
  const [estilo, ...resto] = (text || '').trim().split(/\s+/)
  const ruta = logos[(estilo || '').toLowerCase()]
  const escrito = resto.join(' ').trim()
  if (!ruta || !escrito) {
    await m.reply(`- _Crea un logo con *${usedPrefix + command} <estilo> <texto>*, por ejemplo: *${usedPrefix + command} neon ChimBot*._ 🎨\n- _En *glitch*, *marvel*, *avengers*, *espacio*, *acero* y *lobo* puedes separar dos textos con *|*._`)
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
    await conn.sendMessage(m.chat, { image, caption: m.conCobro() }, { quoted: m })
  } catch (e) {
    console.error('❌ logo:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['logo', 'logos']
handler.coins = (m, { text }) => {
  const [estilo, ...resto] = (text || '').trim().split(/\s+/)
  return leerDatos('effects/logos', {})[(estilo || '').toLowerCase()] && resto.join(' ').trim() ? preciosMonedas.logo : 0
}

export default handler
