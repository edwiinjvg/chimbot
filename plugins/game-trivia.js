import { tag, leerDatos, elegirSinRepetir } from '../lib/simple.js'
import { economia } from '../lib/economy.js'

const tiempoLimite = 30 * 1000
const letras = ['a', 'b', 'c', 'd']

const limpiar = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const activas = new Map()

const barajar = xs => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const textoPregunta = t => [
  `- _Trivia de *${t.categoria}*_ 🧠`,
  '',
  `_${t.pregunta}_ ❓`,
  '',
  ...t.opciones.map((o, i) => `- _*${letras[i].toUpperCase()}.* ${o}_`),
  '',
  `- _Responde con la letra o con la respuesta, tienen *${tiempoLimite / 1000}* segundos._ ⏳`,
  `- _Premio: *${economia.trivia.monedas}* monedas._ 🪙`
].join('\n')

const correcta = t => `*${letras[t.correcta].toUpperCase()}. ${t.opciones[t.correcta]}*`

function elegida(t, texto) {
  const limpio = limpiar(texto)
  const letra = limpio.match(/^(?:(?:es )?la |opcion )?([a-d])$/)
  if (letra) return letras.indexOf(letra[1])
  if (limpio.length > 60) return -1
  const intento = ` ${limpio} `
  const dichas = t.limpias.map((o, i) => intento.includes(` ${o} `) ? i : -1).filter(i => i >= 0)
  return dichas.length === 1 ? dichas[0] : -1
}

let handler = async m => {
  const actual = activas.get(m.chat)
  if (actual) return m.reply(`${textoPregunta(actual)}\n- _Todavía nadie acierta, ¡respondan!_ 👀`)

  const t = elegirSinRepetir(`trivia:${m.chat}`, leerDatos('game/trivia'))
  if (!t?.respuesta || !t.otras?.length) return m.reply('_No hay preguntas de trivia guardadas._')

  const opciones = barajar([t.respuesta, ...t.otras]).slice(0, letras.length)
  if (!opciones.includes(t.respuesta)) opciones[0] = t.respuesta
  const juego = {
    categoria: t.categoria || 'Cultura general',
    pregunta: t.pregunta,
    opciones,
    limpias: opciones.map(limpiar),
    correcta: opciones.indexOf(t.respuesta),
    intentos: new Set()
  }
  juego.timer = setTimeout(() => {
    if (activas.get(m.chat) !== juego) return
    activas.delete(m.chat)
    m.reply(`- _¡Se acabó el tiempo! Nadie acertó._ ⏰\n- _La respuesta era la ${correcta(juego)}._`)
  }, tiempoLimite)
  activas.set(m.chat, juego)
  return m.reply(textoPregunta(juego))
}

handler.before = async (m, { conn, user }) => {
  const juego = activas.get(m.chat)
  if (!juego || m.fromMe || !m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const i = elegida(juego, m.text)
  if (i < 0 || juego.intentos.has(m.sender)) return false
  juego.intentos.add(m.sender)

  if (i !== juego.correcta) {
    m.react('❌')
    return true
  }

  clearTimeout(juego.timer)
  activas.delete(m.chat)
  const monedas = economia.trivia.monedas
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }
  await conn.sendMessage(m.chat, {
    text: `- _*¡${tag(m.sender)}* acertó! Era la ${correcta(juego)}._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['trivia', 'quiz']
handler.exp = 0

export default handler
