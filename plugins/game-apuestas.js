import { rand } from '../lib/simple.js'
import { sendResult } from '../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../lib/helpers/caja.js'
import { buscarRival, retar } from '../lib/pvp.js'
import { economia } from '../lib/economia.js'

const apuestaMinima = economia.apuestaMinima

// Ventaja de la casa contra el bot (los retos entre usuarios son parejos)
const ventaja = {
  cf: 0.40,     // probabilidad de ganar a cara o sello
  ruleta: 0.15, // si ibas a ganar, probabilidad de que la bola caiga en otro color
  dado: 0.05,   // si ibas a ganar, probabilidad de que el bot saque el número más alto
  ppt: 0.20     // si ibas a ganar, probabilidad de que el bot cambie a lo que te gana
}

// Segundos que se espera después de la animación antes de mandar el texto (en ms)
const esperaGif = { cf: 2000, ruleta: 3500, dado: 3000, ppt: 3500 }

// Reacción al mensaje cuando arranca cada juego
const emojiJuego = { cf: '🪙', ruleta: '🎡', dado: '🎲', ppt: '✊' }

const aliasJuegos = {
  cf: 'cf', coinflip: 'cf', caraosello: 'cf',
  ruleta: 'ruleta', roulette: 'ruleta',
  dado: 'dado', dados: 'dado',
  ppt: 'ppt', piedrapapel: 'ppt'
}

let handler = async (m, { conn, user, args, usedPrefix, command }) => {
  const cmd = aliasJuegos[command]

  // Con una mención (o respondiendo a alguien) se juega contra esa persona; si no, contra el bot.
  // La ruleta siempre es contra el bot.
  const rival = cmd === 'ruleta' ? null : buscarRival(conn, m)
  const limpios = args.filter(a => !a.startsWith('@'))
  if (rival) {
    return retar(conn, m, { juego: cmd, rival, args: limpios, usedPrefix })
  }
  args = limpios // si etiquetas al bot, se ignora la mención y se juega contra él

  const uso = {
    cf: `- _Usa *${usedPrefix}cf <cara|sello> <cantidad>* para apostar monedas._\n- _Contra otro usuario: *${usedPrefix}cf @usuario <cara|sello> <cantidad>*._`,
    ruleta: `- _Usa *${usedPrefix}ruleta <rojo|negro|verde> <cantidad>* para apostar monedas._\n- _*Rojo* y *negro* pagan x2, *verde* paga x14._`,
    dado: `- _Usa *${usedPrefix}dado <cantidad>* para apostar monedas contra el bot._\n- _Contra otro usuario: *${usedPrefix}dado @usuario <cantidad>*._`,
    ppt: `- _Usa *${usedPrefix}ppt <piedra|papel|tijera> <cantidad>* para apostar monedas contra el bot._\n- _Contra otro usuario: *${usedPrefix}ppt @usuario <cantidad>*._`
  }

  const eleccion = cmd === 'dado' ? null : (args[0] || '').toLowerCase()
  const cantidad = Number(cmd === 'dado' ? args[0] : args[1])

  const opciones = { cf: ['cara', 'sello'], ruleta: ['rojo', 'negro', 'verde'], ppt: ['piedra', 'papel', 'tijera'] }[cmd]
  if (opciones && !opciones.includes(eleccion)) return m.reply(uso[cmd])

  if ((cmd === 'dado' ? args[0] : args[1]) === undefined) return m.reply(uso[cmd])
  if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para apostar._')
  if (cantidad < apuestaMinima) return m.reply(`_La apuesta mínima es de *${apuestaMinima}* monedas._`)

  if (user.coins < cantidad) {
    return m.reply(`- _No tienes suficientes monedas para apostar *${cantidad}*._ 🪙\n- _Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }

  user.coins -= cantidad
  let premio = 0
  let titulo, ancho, detalle
  let gif

  // Cara o sello
  if (cmd === 'cf') {
    const gana = Math.random() < ventaja.cf
    const salio = gana ? eleccion : (eleccion === 'cara' ? 'sello' : 'cara')
    if (gana) premio = cantidad * 2

    titulo = '  🪙 *「 CARA/SELLO 」* 🪙'
    ancho = 17
    detalle = [`  _Escogiste: *${eleccion}*._`, `  _Cayó: *${salio}*._`]
    gif = `cf-${salio}`
  }

  // Ruleta (0 verde, 1-7 rojo, 8-14 negro)
  if (cmd === 'ruleta') {
    const colorDe = n => n === 0 ? 'verde' : n <= 7 ? 'rojo' : 'negro'
    let numero = rand(0, 14)
    // A veces la bola "se pasa" a otro color
    if (colorDe(numero) === eleccion && Math.random() < ventaja.ruleta) {
      while (colorDe(numero) === eleccion) numero = rand(0, 14)
    }
    const color = colorDe(numero)
    const emoji = { verde: '🟢', rojo: '🔴', negro: '⚫' }[color]
    if (color === eleccion) premio = cantidad * (color === 'verde' ? 14 : 2)

    titulo = '  🎡 *「 RULETA 」* 🎡'
    ancho = 16
    detalle = [`  _Apostaste a: *${eleccion}*._`, `  _Cayó en: ${emoji} *${numero}*._`]
    gif = `ruleta-${numero}`
  }

  // Dados (si empatan gana la casa)
  if (cmd === 'dado') {
    let tu = rand(1, 6)
    let bot = rand(1, 6)
    if (tu > bot && Math.random() < ventaja.dado) [tu, bot] = [bot, tu]
    if (tu > bot) premio = cantidad * 2

    titulo = '   🎲 *「 DADOS 」* 🎲'
    ancho = 15
    detalle = [`      _Tú:  *${tu}*_ ┃ _Bot:  *${bot}*_`]
    gif = `dado-${tu}-${bot}`
  }

  // Piedra, papel o tijera
  if (cmd === 'ppt') {
    const emojis = { piedra: '🪨', papel: '📄', tijera: '✂️' }
    const leGanaA = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' }
    const pierdeContra = { piedra: 'papel', papel: 'tijera', tijera: 'piedra' }
    let botElige = ['piedra', 'papel', 'tijera'][rand(0, 2)]
    // A veces el bot "adivina" y cambia a lo que le gana a tu jugada
    if (leGanaA[eleccion] === botElige && Math.random() < ventaja.ppt) botElige = pierdeContra[eleccion]
    const gana = leGanaA[eleccion] === botElige

    if (eleccion === botElige) premio = cantidad // empate: devuelve la apuesta
    else if (gana) premio = cantidad * 2

    titulo = '   ✊ *「 PPT 」* ✌️'
    ancho = 13
    detalle = [`   _Tú: ${emojis[eleccion]}_ ┃ _Bot: ${emojis[botElige]}_`]
    gif = `ppt-${eleccion}-${botElige}`
  }

  user.coins += premio
  user.exp += economia.expApuesta

  const corto = `${lineaResultado(cantidad, premio)}\n${lineaSaldo(user.coins)}`
  const completo = `${caja(titulo, detalle, ancho)}\n${corto}`

  await m.react(emojiJuego[cmd])
  return sendResult(conn, m, gif, corto, { wait: esperaGif[cmd], fallback: completo })
}

handler.command = Object.keys(aliasJuegos)
handler.registered = true
handler.exp = 0

export default handler