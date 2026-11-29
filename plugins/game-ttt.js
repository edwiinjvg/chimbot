import { buscarRival } from '../lib/pvp.js'
import { contraBot, retar, jugar, partidaDe, reembolsarHuerfana } from '../lib/ttt.js'
import { caja, separador } from '../lib/helpers/caja.js'
import { economia } from '../lib/economia.js'

// Tres en raya (lógica y mensajes en lib/ttt.js; reglas e IA del bot en lib/helpers/ttt-tablero.js).
//   .ttt                              -> muestra las opciones (para que se sepa que se puede jugar contra otro usuario)
//   .ttt bot [facil|normal|imposible] -> contra el bot (.ttt facil, .ttt normal y .ttt imposible también valen)
//   .ttt @usuario [apuesta]           -> reto contra otro usuario (se acepta con .aceptar, que atiende game-pareja.js)
// Para jugar se escribe un número del 1 al 9 (sin prefijo): lo atiende handler.before.

const niveles = {
  facil: 'facil', easy: 'facil',
  normal: 'normal', medio: 'normal',
  imposible: 'imposible', dificil: 'imposible', hard: 'imposible'
}

// Las opciones, para que quien escribe .ttt vea las dos formas de jugar
const panel = p => `${caja(' ❌ *「 TRES EN RAYA 」* ⭕', [
  ` _${p}ttt *bot* → vs el bot._`,
  separador,
  ` _${p}ttt *@usuario* → vs usuario._`
], 18)}
- _Apuesta contra otro usuario con:_
- _${p}ttt *@usuario 500* (mínimo ${economia.ttt.apuestaMinima})._ ⚔️

- _Cambia la dificultad del bot con:_
- _${p}ttt *bot facil*, *normal* o *imposible*._ 🤖`

let handler = async (m, { conn, args, usedPrefix }) => {
  const p = usedPrefix
  const limpios = args.filter(a => !a.startsWith('@')).map(a => a.toLowerCase()) // sin la mención
  const [opcion, nivel] = limpios

  // Con una mención (o respondiendo a alguien) es un reto
  const rival = buscarRival(conn, m)
  if (rival) {
    let apuesta = 0
    if (opcion !== undefined) {
      apuesta = Number(opcion)
      if (!Number.isInteger(apuesta) || apuesta <= 0) {
        return m.reply(`_Usa *${p}ttt @usuario 500* para apostar o solo *${p}ttt @usuario* para retar._ ⚔️`)
      }
    }
    return retar(conn, m, { rival, apuesta, usedPrefix })
  }

  // Contra el bot: .ttt bot [nivel] (o directamente .ttt facil, .ttt normal, .ttt imposible)
  if (['bot', 'ia'].includes(opcion)) {
    const dificultad = nivel === undefined ? 'normal' : niveles[nivel]
    if (!dificultad) return m.reply(`_Nivel no válido, usa *${p}ttt bot facil*, *normal* o *imposible*._ 🤖`)
    return contraBot(conn, m, { dificultad })
  }
  if (niveles[opcion]) return contraBot(conn, m, { dificultad: niveles[opcion] })

  // .ttt solo (o cualquier otra cosa): se muestran las opciones
  return m.reply(panel(p))
}

// ======================
// JUGADAS: se revisa cada mensaje de quien está en una partida
// ======================
handler.before = async (m, { conn, user }) => {
  if (m.fromMe || !m.text) return false

  // Si el bot se reinició con una partida apostada a medias, se devuelven las monedas retenidas
  const devuelto = reembolsarHuerfana(user, m.sender)
  if (devuelto) await m.reply(`_Se te devolvieron *${devuelto}* monedas de una partida que se cortó cuando el bot se reinició._ 🪙`)

  if (!partidaDe(m.sender)) return false

  const texto = m.text.trim()
  if (/^[1-9]$/.test(texto)) return jugar(conn, m, Number(texto))
  return false
}

handler.help = ['ttt', 'ttt bot [facil|normal|imposible]', 'ttt @user [apuesta]']
handler.tags = ['juegos']
handler.command = ['ttt', 'tresenraya', 'tictactoe']
handler.registered = true
handler.allowPrivate = true // contra el bot también se puede jugar por privado
handler.exp = 0 // el XP lo dan las victorias, no empezar partidas

export default handler