import { ECONOMIA } from '../lib/economia.js'
import { rand } from '../lib/simple.js'
import { sendResult } from '../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../lib/helpers/caja.js'

const MIN_BET = 250
const SEMILLA = 5000   // el pozo nunca baja de esta cantidad
const APORTE = 0.10    // parte de cada apuesta perdida que va al pozo

// [nombre de la animación, símbolo, multiplicador, probabilidad en %]
const TRIPLES = [
  ['diamante', '💎', 20, 0.5],
  ['estrella', '⭐', 10, 1],
  ['campana', '🔔', 6, 2],
  ['sandia', '🍉', 4, 3],
  ['uva', '🍇', 3, 4],
  ['limon', '🍋', 2, 5],
  ['cereza', '🍒', 1.5, 6]
]
const P_JACKPOT = 0.3 // 7️⃣ 7️⃣ 7️⃣: se lleva todo el pozo
const P_PAR = 10      // dos iguales: recuperas tu apuesta

// Combinaciones que se muestran en cada caso (cada una tiene su animación)
const PARES = [
  ['🍒', '🍒', '🍋'], ['🍋', '🍇', '🍋'], ['🍉', '🍉', '🔔'], ['⭐', '🍇', '🍇'],
  ['7️⃣', '7️⃣', '🍒'], ['💎', '🍉', '💎'], ['🔔', '⭐', '⭐'], ['7️⃣', '🍋', '7️⃣']
]
const SIN_PREMIO = [
  ['🍒', '🍋', '🍇'], ['🍉', '🔔', '⭐'], ['💎', '7️⃣', '🍒'], ['🍇', '🍒', '🔔'], ['⭐', '🍋', '💎'],
  ['🍋', '🍉', '7️⃣'], ['🔔', '💎', '🍇'], ['7️⃣', '⭐', '🍉'], ['🍒', '🔔', '💎'], ['🍇', '7️⃣', '🍋']
]

// El pozo es de todos los jugadores y se guarda en la base de datos
function leerPozo() {
  const db = global.db.data
  if (!Number.isFinite(db.jackpot) || db.jackpot < SEMILLA) db.jackpot = SEMILLA
  return db.jackpot
}

let handler = async (m, { conn, user, args, usedPrefix }) => {
  // Sin cantidad: tabla de premios, cómo jugar y el pozo
  if (args[0] === undefined) {
    const premios = TRIPLES.map(([, s, mult]) => ` ${s}${s}${s} → _x${mult}_`)
    const menu = caja(' 🎰 *「 JACKPOT 」* 🎰', [' 7️⃣7️⃣7️⃣ → _todo el pozo._', ...premios])
    return m.reply(
      `${menu}\n- _Usa *${usedPrefix}jackpot <cantidad>* para apostar._\n- _Con *2* iguales recuperas tu apuesta._\n- _Pozo acumulado: *${leerPozo()}* monedas._ 💰`
    )
  }

  const apuesta = Number(args[0])
  if (!Number.isInteger(apuesta) || apuesta <= 0) return m.reply('_Ingresa una cantidad válida para apostar._')
  if (apuesta < MIN_BET) return m.reply(`_La apuesta mínima es de *${MIN_BET}* monedas._`)
  if (user.coins < apuesta) {
    return m.reply(`_No tienes suficientes monedas para apostar *${apuesta}*._ 🪙\n\n_Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }

  user.coins -= apuesta
  user.exp += ECONOMIA.expApuesta

  // Sorteo: jackpot, tres iguales, dos iguales o nada
  const tirada = Math.random() * 100
  let acumulado = P_JACKPOT
  let triple = null
  for (const t of TRIPLES) {
    acumulado += t[3]
    if (tirada < acumulado) { triple = t; break }
  }

  let casillas, gif, premio = 0
  let primeraLinea = null // solo cambia con el jackpot

  if (tirada < P_JACKPOT) {
    // El pozo, o x10 de la apuesta si el pozo es más chico
    premio = Math.max(leerPozo(), apuesta * 10)
    global.db.data.jackpot = SEMILLA
    casillas = ['7️⃣', '7️⃣', '7️⃣']
    gif = 'jackpot-777'
    primeraLinea = `- _¡JACKPOT! Ganaste *${premio - apuesta}* monedas!_ 🎉`
  } else if (triple) {
    const [nombre, simbolo, mult] = triple
    premio = Math.floor(apuesta * mult)
    casillas = [simbolo, simbolo, simbolo]
    gif = `jackpot-tres-${nombre}`
  } else if (tirada < acumulado + P_PAR) {
    const n = rand(0, PARES.length - 1)
    premio = apuesta
    casillas = PARES[n]
    gif = `jackpot-par-${n}`
  } else {
    // Lo que se pierde alimenta el pozo
    const n = rand(0, SIN_PREMIO.length - 1)
    global.db.data.jackpot = leerPozo() + Math.floor(apuesta * APORTE)
    casillas = SIN_PREMIO[n]
    gif = `jackpot-nada-${n}`
  }

  user.coins += premio

  // Con GIF: el gif solo y debajo solo el resultado. Sin GIF (gifs desactivados o sin archivo): la caja completa.
  const corto = `${primeraLinea ?? lineaResultado(apuesta, premio)}\n${lineaSaldo(user.coins)}`
  const completo = `${caja(' 🎰 *「 JACKPOT 」* 🎰', [`        ${casillas.join(' ┃ ')}`], 15)}\n${corto}`

  await m.react('🎰')
  return sendResult(conn, m, gif, corto, { wait: 3000, fallback: completo })
}

handler.help = ['jackpot <cantidad>']
handler.tags = ['economia']
handler.command = ['jackpot', 'jp', 'slot']
handler.registered = true
handler.exp = 0

export default handler