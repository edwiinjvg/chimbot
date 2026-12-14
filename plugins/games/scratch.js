import { economia } from '../../lib/economy.js'
import { rand } from '../../lib/simple.js'
import { sendResult, enEspera } from '../../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../../lib/helpers/caja.js'

const precioRaspadita = 750

const tablaPremios = [
  ['cereza', '🍒', 2, 17.5],
  ['limon', '🍋', 3, 8],
  ['uva', '🍇', 5, 5],
  ['corona', '👑', 20, 0.5]
]

const sinPremio = [
  ['🍋', '🍒', '🍇'],
  ['🍒', '👑', '🍒'],
  ['👑', '🍋', '🍇'],
  ['🍒', '🍇', '👑'],
  ['🍋', '👑', '🍒'],
  ['👑', '🍒', '🍇'],
  ['🍒', '🍋', '👑'],
  ['👑', '👑', '🍒']
]

const emojiComprar = '👍'
const esperaReaccion = 60_000
const pendientes = new Map()

let handler = async (m, { conn, user, command }) => {
  if (command !== 'raspar') {
    const premios = [...tablaPremios].reverse().map(([, e, mult]) => ` ${e}${e}${e} → _x${mult}_`)
    const enviado = await m.reply(
      `${caja(' 🎟️ *「 RASPADITA 」* 🎟️', premios)}\n- _Cada raspadita cuesta *${precioRaspadita}* monedas._ 🪙\n- _Reacciona con ${emojiComprar} para comprar una._`
    )
    const id = enviado?.key?.id
    if (id) {
      pendientes.set(id, {
        sender: m.sender, senderPn: m.pn?.(m.sender), mensaje: m,
        timer: setTimeout(() => pendientes.delete(id), esperaReaccion).unref()
      })
    }
    return
  }

  return raspar(conn, m, user)
}

handler.before = async (m, { conn, user }) => {
  if (m.mtype !== 'reactionMessage' || m.fromMe) return false
  const id = m.msg?.key?.id
  const p = pendientes.get(id)
  if (!p) return false
  if (m.sender !== p.sender && m.pn?.(m.sender) !== p.senderPn) return true
  if (!m.msg.text?.startsWith(emojiComprar)) return true

  clearTimeout(p.timer)
  pendientes.delete(id)
  await raspar(conn, p.mensaje, user)
  return true
}

async function raspar(conn, m, user) {
  if (user.coins < precioRaspadita) {
    return m.reply(`- _No tienes suficientes monedas para comprar una raspadita de *${precioRaspadita}*._ 🪙\n- _Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }
  if (await enEspera(m, user)) return

  user.coins -= precioRaspadita
  user.exp += economia.expApuesta

  const tirada = Math.random() * 100
  let acumulado = 0
  let ganado = null
  for (const premio of tablaPremios) {
    acumulado += premio[3]
    if (tirada < acumulado) { ganado = premio; break }
  }

  let casillas, gif, premio = 0
  if (ganado) {
    const [nombre, simbolo, mult] = ganado
    premio = Math.floor(precioRaspadita * mult)
    casillas = [simbolo, simbolo, simbolo]
    gif = `raspadita-${nombre}`
  } else {
    const n = rand(0, sinPremio.length - 1)
    casillas = sinPremio[n]
    gif = `raspadita-nada-${n}`
  }

  user.coins += premio

  const corto = `${lineaResultado(precioRaspadita, premio)}\n${lineaSaldo(user.coins)}`
  const completo = `${caja(' 🎟️ *「 RASPADITA 」* 🎟️', [`        ${casillas.join(' ┃ ')}`], 16)}\n${corto}`

  await m.react('🎟️')
  return sendResult(conn, m, gif, corto, { wait: 3000, fallback: completo })
}

handler.command = ['raspadita', 'raspa', 'scratch', 'raspar']
handler.registered = true
handler.exp = 0

export default handler