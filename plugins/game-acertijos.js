import { tag, leerDatos, elegirSinRepetir } from '../lib/simple.js'
import { caja } from '../lib/helpers/caja.js'
import { economia } from '../lib/economia.js'

const tiempoLimite = 60 * 1000
const premioBase = economia.acertijo.monedas

const limpiar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const activos = new Map()

const emojiPista = '👍'

async function enviar(m, texto, juego) {
  const enviado = await m.reply(texto)
  if (enviado?.key?.id) juego.mensajes.add(enviado.key.id)
}

let handler = async (m) => {
  const actual = activos.get(m.chat)

  if (actual) {
    return enviar(m, `${caja(' 🧩 *「 ACERTIJO 」* 🧩', [` _${actual.pregunta}_`])}\n- _Todavía nadie lo ha adivinado, ¡respondan!_ ⏳${actual.pista ? '' : `\n- _Reacciona con ${emojiPista} para ver una pista._`}`, actual)
  }

  const acertijo = elegirSinRepetir(`acertijo:${m.chat}`, leerDatos('acertijos'))
  if (!acertijo?.respuestas?.length) return m.reply('_No hay acertijos guardados._')

  const { pregunta, respuestas } = acertijo
  const juego = { pregunta, respuesta: respuestas[0], respuestas: respuestas.map(limpiar), pista: null, mensajes: new Set() }
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie lo adivinó._ ⏰\n- _La respuesta era *${juego.respuesta}*._`)
  }, tiempoLimite)
  activos.set(m.chat, juego)

  return enviar(m,
    `${caja(' 🧩 *「 ACERTIJO 」* 🧩', [` _${pregunta}_`])}\n- _Tienen *${tiempoLimite / 1000}* segundos para responder._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`,
    juego
  )
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    const r = juego.respuesta
    juego.pista = `${r[0].toUpperCase()}${' _'.repeat(r.length - 1)} (${r.length} letras)`
    await conn.sendMessage(m.chat, { text: `- _Pista: *${juego.pista}*_ 💡\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙` })
    return true
  }

  if (!m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const intento = ` ${limpiar(m.text)} `
  if (intento.length > 60) return false
  if (!juego.respuestas.some(r => intento.includes(` ${r} `))) return false

  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = juego.pista ? Math.floor(premioBase / 2) : premioBase
  const ganador = user
  let premio
  if (ganador.registered) {
    ganador.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }

  await conn.sendMessage(m.chat, {
    text: `- _¡*${tag(m.sender)}* acertó! La respuesta era *${juego.respuesta}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['acertijo', 'acertijos', 'adivinanza']
handler.exp = 0

export default handler
