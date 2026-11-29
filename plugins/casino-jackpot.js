import { economia } from '../lib/economia.js'
import { rand } from '../lib/simple.js'
import { sendResult } from '../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../lib/helpers/caja.js'

const apuestaMinima = 250
const semilla = 5000   // el pozo nunca baja de esta cantidad
const aporte = 0.10    // parte de cada apuesta perdida que va al pozo

// [nombre de la animación, símbolo, multiplicador, probabilidad en %]
const triples = [
  ['diamante', '💎', 20, 0.5],
  ['estrella', '⭐', 10, 1],
  ['campana', '🔔', 6, 2],
  ['sandia', '🍉', 4, 3],
  ['uva', '🍇', 3, 4],
  ['limon', '🍋', 2, 5],
  ['cereza', '🍒', 1.5, 6]
]
const probJackpot = 0.3 // 7️⃣ 7️⃣ 7️⃣: se lleva todo el pozo
const probPar = 10      // dos iguales: recuperas tu apuesta

// Combinaciones que se muestran en cada caso (cada una tiene su animación)
const pares = [
  ['🍒', '🍒', '🍋'], ['🍋', '🍇', '🍋'], ['🍉', '🍉', '🔔'], ['⭐', '🍇', '🍇'],
  ['7️⃣', '7️⃣', '🍒'], ['💎', '🍉', '💎'], ['🔔', '⭐', '⭐'], ['7️⃣', '🍋', '7️⃣']
]
const sinPremio = [
  ['🍒', '🍋', '🍇'], ['🍉', '🔔', '⭐'], ['💎', '7️⃣', '🍒'], ['🍇', '🍒', '🔔'], ['⭐', '🍋', '💎'],
  ['🍋', '🍉', '7️⃣'], ['🔔', '💎', '🍇'], ['7️⃣', '⭐', '🍉'], ['🍒', '🔔', '💎'], ['🍇', '7️⃣', '🍋']
]

// El pozo es de todos los jugadores y se guarda en la base de datos
function leerPozo() {
  const db = global.db.data
  if (!Number.isFinite(db.jackpot) || db.jackpot < semilla) db.jackpot = semilla
  return db.jackpot
}

let handler = async (m, { conn, user, args, usedPrefix }) => {
  // Sin cantidad: tabla de premios, cómo jugar y el pozo
  if (args[0] === undefined) {
    const premios = triples.map(([, s, mult]) => ` ${s}${s}${s} → _x${mult}_`)
    const menu = caja(' 🎰 *「 JACKPOT 」* 🎰', [' 7️⃣7️⃣7️⃣ → _todo el pozo._', ...premios])
    return m.reply(
      `${menu}\n- _Usa *${usedPrefix}jackpot <cantidad>* para apostar._\n- _Con *2* iguales recuperas tu apuesta._\n- _Pozo acumulado: *${leerPozo()}* monedas._ 💰`
    )
  }

  const apuesta = Number(args[0])
  if (!Number.isInteger(apuesta) || apuesta <= 0) return m.reply('_Ingresa una cantidad válida para apostar._')
  if (apuesta < apuestaMinima) return m.reply(`_La apuesta mínima es de *${apuestaMinima}* monedas._`)
  if (user.coins < apuesta) {
    return m.reply(`_No tienes suficientes monedas para apostar *${apuesta}*._ 🪙\n\n_Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }

  user.coins -= apuesta
  user.exp += economia.expApuesta

  // Sorteo: jackpot, tres iguales, dos iguales o nada
  const tirada = Math.random() * 100
  let acumulado = probJackpot
  let triple = null
  for (const t of triples) {
    acumulado += t[3]
    if (tirada < acumulado) { triple = t; break }
  }

  let casillas, gif, premio = 0
  let primeraLinea = null // solo cambia con el jackpot

  if (tirada < probJackpot) {
    // El pozo, o x10 de la apuesta si el pozo es más chico
    premio = Math.max(leerPozo(), apuesta * 10)
    global.db.data.jackpot = semilla
    casillas = ['7️⃣', '7️⃣', '7️⃣']
    gif = 'jackpot-777'
    primeraLinea = `- _¡JACKPOT! Ganaste *${premio - apuesta}* monedas!_ 🎉`
  } else if (triple) {
    const [nombre, simbolo, mult] = triple
    premio = Math.floor(apuesta * mult)
    casillas = [simbolo, simbolo, simbolo]
    gif = `jackpot-tres-${nombre}`
  } else if (tirada < acumulado + probPar) {
    const n = rand(0, pares.length - 1)
    premio = apuesta
    casillas = pares[n]
    gif = `jackpot-par-${n}`
  } else {
    // Lo que se pierde alimenta el pozo
    const n = rand(0, sinPremio.length - 1)
    global.db.data.jackpot = leerPozo() + Math.floor(apuesta * aporte)
    casillas = sinPremio[n]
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