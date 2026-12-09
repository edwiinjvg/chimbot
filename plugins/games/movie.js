import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const tiempoLimite = 60 * 1000
const premioBase = economia.pelicula.monedas

const limpiar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const activos = new Map()

const emojiPista = '👍'

const huecos = titulo => titulo.split(' ').map(p => p[0] + ' _'.repeat(Math.max(p.length - 1, 0))).join('   ')

async function enviar(m, texto, juego) {
  const enviado = await m.reply(texto)
  if (enviado?.key?.id) juego.mensajes.add(enviado.key.id)
}

let handler = async (m) => {
  const actual = activos.get(m.chat)

  if (actual) {
    return enviar(m, `${actual.emojis}\n\n- _Todavía nadie adivina la película, ¡respondan!_ ⏳${actual.pista ? '' : `\n- _Reacciona con ${emojiPista} para ver una pista._`}`, actual)
  }

  const pelicula = elegirSinRepetir(`pelicula:${m.chat}`, leerDatos('game/movie'))
  if (!pelicula?.titulo) return m.reply('_No hay películas guardadas._')

  const { emojis, titulo, genero } = pelicula
  const juego = { emojis, titulo, genero, respuestas: [titulo, ...(pelicula.acepta || [])].map(limpiar), pista: null, mensajes: new Set(), origen: m }
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie la adivinó._ ⏰\n- _La película era *${juego.titulo}*._ 🎬`)
  }, tiempoLimite)
  activos.set(m.chat, juego)

  return enviar(m,
    `🎬 *¿Qué película es?* 🎬\n\n${emojis}\n\n- _Tienen *${tiempoLimite / 1000}* segundos para responder._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`,
    juego
  )
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    juego.pista = huecos(juego.titulo)
    await conn.sendMessage(m.chat, { text: `- _Pista: *${juego.pista}*_ 💡\n- _Género: *${juego.genero}*._ 🎞️\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙` }, { quoted: juego.origen })
    return true
  }

  if (!m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const intento = ` ${limpiar(m.text)} `
  if (intento.length > 80) return false
  if (!juego.respuestas.some(r => intento.includes(` ${r} `))) return false

  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = juego.pista ? Math.floor(premioBase / 2) : premioBase
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }

  await conn.sendMessage(m.chat, {
    text: `- _*¡${tag(m.sender)}* acertó! La película era *${juego.titulo}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['pelicula', 'peli', 'emojipeli']
handler.exp = 0

export default handler
