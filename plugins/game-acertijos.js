import { tag } from '../lib/simple.js'
import { caja } from '../lib/helpers/caja.js'
import { leerDatos, elegirSinRepetir } from '../lib/helpers/data.js'
import { economia } from '../lib/economia.js'

const tiempoLimite = 60 * 1000 // para responder
const premioBase = economia.acertijo.monedas // con pista, la mitad

// Los acertijos están en storage/data/acertijos.json:
// { "pregunta": "...", "respuestas": ["la que se muestra", "otras válidas"] }

// Sin tildes, en minúsculas y sin signos (para comparar respuestas)
const limpiar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const activos = new Map() // chat -> acertijo en curso

let handler = async (m, { usedPrefix, command }) => {
  const actual = activos.get(m.chat)

  // ======================
  // .pista
  // ======================
  if (command === 'pista') {
    if (!actual) return m.reply(`_No hay ningún acertijo en curso. Escribe *${usedPrefix}acertijo* para empezar uno._ 🧩`)
    if (actual.pista) return m.reply(`_Ya se dio la pista: *${actual.pista}*_ 💡`)

    const r = actual.respuesta
    actual.pista = `${r[0].toUpperCase()}${' _'.repeat(r.length - 1)} (${r.length} letras)`
    return m.reply(`- _Pista: *${actual.pista}*_ 💡\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙`)
  }

  // ======================
  // .acertijo
  // ======================
  if (actual) {
    return m.reply(`${caja(' 🧩 *「 ACERTIJO 」* 🧩', [` _${actual.pregunta}_`])}\n- _Todavía nadie lo ha adivinado, ¡respondan!_ ⏳`)
  }

  const acertijo = elegirSinRepetir(`acertijo:${m.chat}`, leerDatos('acertijos'))
  if (!acertijo?.respuestas?.length) return m.reply('_No hay acertijos guardados._')

  const { pregunta, respuestas } = acertijo
  const juego = { pregunta, respuesta: respuestas[0], respuestas: respuestas.map(limpiar), pista: null }
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie lo adivinó._ ⏰\n- _La respuesta era *${juego.respuesta}*._`)
  }, tiempoLimite)
  activos.set(m.chat, juego)

  return m.reply(
    `${caja(' 🧩 *「 ACERTIJO 」* 🧩', [` _${pregunta}_`])}\n- _Tienen *${tiempoLimite / 1000}* segundos para responder._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Escribe *${usedPrefix}pista* si se atascan._ 💡`
  )
}

// ======================
// RESPUESTAS: se revisa cada mensaje del chat mientras hay un acertijo en curso
// ======================
handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe || !m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false // los comandos siguen normal

  const intento = ` ${limpiar(m.text)} `
  if (intento.length > 60) return false
  if (!juego.respuestas.some(r => intento.includes(` ${r} `))) return false

  // ¡Acertó!
  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = juego.pista ? Math.floor(premioBase / 2) : premioBase
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, así que no recibe premio._ 😿'
  }

  await conn.sendMessage(m.chat, {
    text: `- _¡*${tag(m.sender)}* acertó! La respuesta era *${juego.respuesta}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.help = ['acertijo', 'pista']
handler.tags = ['juegos']
handler.command = ['acertijo', 'acertijos', 'adivinanza', 'pista']
handler.exp = 0 // los acertijos no dan XP, solo monedas

export default handler
