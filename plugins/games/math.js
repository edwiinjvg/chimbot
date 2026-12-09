import { tag } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const tiempos = { facil: 20, normal: 30, dificil: 45 }
const nombres = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' }
const maxFallos = 2
const activos = new Map()

const azar = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const alAzar = lista => lista[Math.floor(Math.random() * lista.length)]

const generadores = {
  facil: [
    () => { const a = azar(5, 60), b = azar(5, 60); return [`${a} + ${b}`, a + b] },
    () => { const a = azar(20, 99), b = azar(2, a - 1); return [`${a} - ${b}`, a - b] },
    () => { const a = azar(2, 10), b = azar(2, 10); return [`${a} × ${b}`, a * b] },
    () => { const b = azar(2, 10), r = azar(2, 10); return [`${b * r} ÷ ${b}`, r] }
  ],
  normal: [
    () => { const a = azar(3, 15), b = azar(3, 12), c = azar(5, 60); return [`${a} × ${b} + ${c}`, a * b + c] },
    () => { const a = azar(3, 15), b = azar(3, 12), c = azar(5, 40); return [`${a} × ${b} - ${c}`, a * b - c] },
    () => { const a = azar(20, 150), b = azar(20, 150), c = azar(10, 90); return [`${a} + ${b} - ${c}`, a + b - c] },
    () => { const b = azar(3, 12), r = azar(3, 15), c = azar(5, 50); return [`${b * r} ÷ ${b} + ${c}`, r + c] },
    () => { const a = azar(12, 25), b = azar(11, 19); return [`${a} × ${b}`, a * b] }
  ],
  dificil: [
    () => { const a = azar(5, 30), b = azar(5, 30), c = azar(3, 12), d = azar(10, 99); return [`(${a} + ${b}) × ${c} - ${d}`, (a + b) * c - d] },
    () => { const a = azar(6, 20), b = azar(6, 20), c = azar(6, 20), d = azar(6, 20); return [`${a} × ${b} + ${c} × ${d}`, a * b + c * d] },
    () => { const a = azar(11, 30), b = azar(10, 99); return [`${a}² - ${b}`, a * a - b] },
    () => { const a = azar(21, 49), b = azar(21, 49); return [`${a} × ${b}`, a * b] },
    () => { const b = azar(4, 15), r = azar(5, 20), c = azar(3, 9), d = azar(5, 60); return [`${b * r} ÷ ${b} × ${c} + ${d}`, r * c + d] }
  ]
}

const nivelDe = texto => {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
  if (/^(facil|f|easy|1)$/.test(t)) return 'facil'
  if (/^(dificil|d|hard|3)$/.test(t)) return 'dificil'
  if (/^(normal|n|medio|2)$/.test(t)) return 'normal'
  return t ? null : 'normal'
}

const textoCuenta = j => `🧮 *¿Cuánto es?* 🧮\n\n*${j.cuenta}*\n\n- _Nivel: *${nombres[j.nivel]}*._ 📊\n- _Tienen *${tiempos[j.nivel]}* segundos para responder._ ⏳\n- _Premio: *${economia.mates[j.nivel]}* monedas._ 🪙`

let handler = async (m, { text, usedPrefix, command }) => {
  const actual = activos.get(m.chat)
  if (actual) return m.reply(`${textoCuenta(actual)}\n\n_Todavía nadie la resuelve, ¡respondan!_ ⏳`)

  const nivel = nivelDe(text)
  if (!nivel) return m.reply(`- _Usa *${usedPrefix + command}*, o elige un nivel: *facil*, *normal* o *dificil*._\n- _Ejemplo: *${usedPrefix + command} dificil*_ 🧮`)

  const [cuenta, resultado] = alAzar(generadores[nivel])()
  const juego = { nivel, cuenta, resultado, fallos: new Map() }
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie la resolvió._ ⏰\n- _*${cuenta}* = *${resultado}*_ 🧮`)
  }, tiempos[nivel] * 1000)
  activos.set(m.chat, juego)
  return m.reply(`${textoCuenta(juego)}\n- _Cada uno tiene *${maxFallos}* intentos._ 🎯`)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe || !m.text) return false
  const limpio = m.text.trim().replace(/\s+/g, '').replace(/^(es|=)/i, '')
  if (!/^-?\d+$/.test(limpio)) return false

  const fallos = juego.fallos.get(m.sender) || 0
  if (fallos >= maxFallos) return false

  if (Number(limpio) !== juego.resultado) {
    juego.fallos.set(m.sender, fallos + 1)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    return true
  }

  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = economia.mates[juego.nivel]
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }

  await conn.sendMessage(m.chat, {
    text: `- _*¡${tag(m.sender)}* acertó!_ 🎉\n- _*${juego.cuenta}* = *${juego.resultado}*_ 🧮\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['mates', 'matematicas', 'math', 'calculo']
handler.exp = 0

export default handler
