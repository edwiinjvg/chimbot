import { getName, getTarget, readData } from '../../lib/simple.js'
import { getBuffer, lolhumanFile } from '../../lib/helpers/http.js'
import { isImage, saveRecent, photoBuffer, photoUrl, asFile, noPhoto } from '../../lib/helpers/media.js'
import { coinPrices } from '../../lib/economy.js'

const api = 'https://api.some-random-api.com/canvas/'
const maxCaracteres = 150
const efectos = () => readData('effects/effects', {})

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const { foto = {}, texto = {}, lol = {}, alias = {} } = efectos()
  const efecto = alias[command.toLowerCase()] || command.toLowerCase()
  const mencionado = getTarget(m, '')
  const objetivo = mencionado || m.sender

  if (lol[efecto]) {
    await m.espera('🎨')
    try {
      const png = await photoBuffer(conn, m, objetivo, !!mencionado, efecto === 'toanime' ? 768 : 512)
      if (!png) return noPhoto(conn, m, objetivo, usedPrefix, command)
      const image = await lolhumanFile(lol[efecto], {}, { archivos: { img: asFile(png) }, timeout: 90_000 })
      await conn.sendMessage(m.chat, { image, caption: m.withCharge() }, { quoted: m })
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
    const nombre = getName(conn, m, who) || who.split('@')[0]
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
    const avatar = await photoUrl(conn, m, objetivo, !!mencionado)
    if (!avatar) return noPhoto(conn, m, objetivo, usedPrefix, command)
    const query = new URLSearchParams({ ...params, avatar })
    const image = await getBuffer(`${api}${foto[efecto] || texto[efecto]}?${query}`, { timeout: 45_000 })
    await conn.sendMessage(m.chat, { image, caption: m.withCharge() }, { quoted: m })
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
  return texto[efecto] && efecto !== 'mentiroso' && !escrito ? 0 : coinPrices.efecto
}

handler.before = m => {
  if (!m.fromMe && isImage(m)) saveRecent(m)
}

export default handler
