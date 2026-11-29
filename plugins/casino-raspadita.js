import { economia } from '../lib/economia.js'
import { rand } from '../lib/simple.js'
import { sendResult } from '../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../lib/helpers/caja.js'

const precioRaspadita = 500

// [multiplicador del precio, emoji, probabilidad en %]  (el resto de las veces no sale nada)
const tablaPremios = [
  [0.5, '🍋', 20],
  [1, '🍒', 12],
  [2, '🍇', 7.5],
  [5, '🔔', 3.2],
  [20, '💎', 1],
  [50, '👑', 0.3]
]

// Cuando no hay premio sale una de estas 6 combinaciones (cada una tiene su animación)
const sinPremio = [
  ['🍋', '🍒', '🍇'],
  ['🔔', '💎', '👑'],
  ['🍋', '🍋', '🔔'],
  ['🍒', '👑', '🍒'],
  ['💎', '🍇', '🍇'],
  ['👑', '🍋', '💎']
]

let handler = async (m, { conn, user, usedPrefix, command }) => {

  // ======================
  // .raspadita: tabla de premios, precio y cómo comprar
  // ======================
  if (command !== 'raspar') {
    const premios = [...tablaPremios].reverse().map(([mult, e]) => ` ${e}${e}${e} → _x${mult}_`)
    return m.reply(
      `${caja(' 🎟️ *「 RASPADITA 」* 🎟️', premios)}\n- _Cada raspadita cuesta *${precioRaspadita}* monedas._ 🪙\n- _Para comprar una raspadita escribe *${usedPrefix}raspar*._`
    )
  }

  // ======================
  // .raspar: compra y juega
  // ======================
  if (user.coins < precioRaspadita) {
    return m.reply(`_No tienes suficientes monedas para comprar una raspadita de *${precioRaspadita}*._ 🪙\n\n_Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }

  user.coins -= precioRaspadita
  user.exp += economia.expApuesta

  // Sorteo del premio
  const tirada = Math.random() * 100
  let acumulado = 0
  let ganado = null
  for (const premio of tablaPremios) {
    acumulado += premio[2]
    if (tirada < acumulado) { ganado = premio; break }
  }

  // Si ganas salen 3 iguales; si no, una de las combinaciones sin premio
  let casillas, gif, premio = 0
  if (ganado) {
    premio = Math.floor(precioRaspadita * ganado[0])
    casillas = [ganado[1], ganado[1], ganado[1]]
    gif = `raspadita-${precioRaspadita * ganado[0]}`
  } else {
    const n = rand(0, sinPremio.length - 1)
    casillas = sinPremio[n]
    gif = `raspadita-nada-${n}`
  }

  user.coins += premio

  // Con GIF: el gif solo y debajo solo el resultado. Sin GIF (gifs desactivados o sin archivo): la caja completa.
  const corto = `${lineaResultado(precioRaspadita, premio)}\n${lineaSaldo(user.coins)}`
  const completo = `${caja(' 🎟️ *「 RASPADITA 」* 🎟️', [`        ${casillas.join(' ┃ ')}`], 16)}\n${corto}`

  await m.react('🎟️')
  return sendResult(conn, m, gif, corto, { wait: 3000, fallback: completo })
}

handler.help = ['raspadita', 'raspar']
handler.tags = ['economia']
handler.command = ['raspadita', 'raspa', 'scratch', 'raspar']
handler.registered = true
handler.exp = 0

export default handler