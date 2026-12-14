import { nombreDe, getTarget, leerDatos } from '../../lib/simple.js'
import { getBuffer, lolhumanArchivo } from '../../lib/helpers/http.js'
import { esImagen, guardarReciente, bufferFoto, linkFoto, comoArchivo, sinFoto } from '../../lib/helpers/media.js'
import { preciosMonedas } from '../../lib/economy.js'

const api = 'https://api.some-random-api.com/canvas/'
const maxCaracteres = 150
const efectos = () => leerDatos('effects/effects', {})

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const { foto = {}, texto = {}, lol = {}, alias = {} } = efectos()
  const efecto = alias[command.toLowerCase()] || command.toLowerCase()
  const mencionado = getTarget(m, '')
  const objetivo = mencionado || m.sender

  if (lol[efecto]) {
    await m.espera('🎨')
    try {
      const png = await bufferFoto(conn, m, objetivo, !!mencionado, efecto === 'toanime' ? 768 : 512)
      if (!png) return sinFoto(conn, m, objetivo, usedPrefix, command)
      const image = await lolhumanArchivo(lol[efecto], {}, { archivos: { img: comoArchivo(png) }, timeout: 90_000 })
      await conn.sendMessage(m.chat, { image, caption: m.conCobro() }, { quoted: m })
    } catch (e) {
      console.error(`❌ ${command}:`, e.message)
      await m.reply(global.messages.error)
      return false
    }
    return
  }

  const who = m.pn(objetivo)
  let params = {}
  if (texto[efecto]) {
    const escrito = text.replace(/@\d+/g, '').trim() || (efecto !== 'mentiroso' && !m.mentionedJid?.length ? (m.quoted?.text || '').trim() : '')
    if (!escrito && efecto !== 'mentiroso') {
      await m.reply(`_Crea la imagen con *${usedPrefix + command} <texto>*._ 🎨`)
      return false
    }
    if (escrito.length > maxCaracteres) {
      await m.reply(`_El texto no puede superar los *${maxCaracteres}* caracteres._ 🔠`)
      return false
    }
    const nombre = nombreDe(conn, m, who) || who.split('@')[0]
    params = {
      tweet: { displayname: nombre, username: nombre.toLowerCase().replace(/\s+/g, ''), comment: escrito, theme: 'dark' },
      ytcomment: { username: nombre, comment: escrito },
      oogway: { quote: escrito },
      estupido: { dog: escrito },
      mentiroso: { username: nombre }
    }[efecto]
  }

  await m.espera('🎨')
  try {
    const avatar = await linkFoto(conn, m, objetivo, !!mencionado)
    if (!avatar) return sinFoto(conn, m, objetivo, usedPrefix, command)
    const query = new URLSearchParams({ ...params, avatar })
    const image = await getBuffer(`${api}${foto[efecto] || texto[efecto]}?${query}`, { timeout: 45_000 })
    await conn.sendMessage(m.chat, { image, caption: m.conCobro() }, { quoted: m })
  } catch (e) {
    console.error(`❌ ${command}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

Object.defineProperty(handler, 'command', { get: () => Object.values(efectos()).flatMap(Object.keys), enumerable: true })

handler.coins = (m, { text, command }) => {
  const { texto = {}, alias = {} } = efectos()
  const efecto = alias[command] || command
  const escrito = (text || '').replace(/@\d+/g, '').trim() || (m.quoted?.text || '').trim()
  return texto[efecto] && efecto !== 'mentiroso' && !escrito ? 0 : preciosMonedas.efecto
}

handler.before = m => {
  if (!m.fromMe && esImagen(m)) guardarReciente(m)
}

export default handler
