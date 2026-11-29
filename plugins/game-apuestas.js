import { rand } from '../lib/simple.js'
import { sendResult } from '../lib/helpers/media.js'
import { caja, lineaResultado, lineaSaldo } from '../lib/helpers/caja.js'
import { buscarRival, retar } from '../lib/pvp.js'
import { economia } from '../lib/economia.js'

const apuestaMinima = 250

// Segundos que se espera después de la animación antes de mandar el texto (en ms)
const esperaGif = { cf: 2000, ruleta: 3500, dado: 3000, ppt: 3500 }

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
  const limpios = args.filter(a => !a.startsWith('@')) // los argumentos sin la mención
  if (rival) {
    return retar(conn, m, { juego: cmd, rival, args: limpios, usedPrefix })
  }
  args = limpios // si etiquetas al bot, se ignora la mención y se juega contra él

  const uso = {
    cf: `_Usa *${usedPrefix}cf <cara|sello> <cantidad>* para apostar monedas._ 🪙\n_Contra otro usuario: *${usedPrefix}cf @usuario <cara|sello> <cantidad>*._`,
    ruleta: `_Usa *${usedPrefix}ruleta <rojo|negro|verde> <cantidad>* para apostar monedas._ 🪙\n_*Rojo* y *negro* pagan x2, *verde* paga x14._`,
    dado: `_Usa *${usedPrefix}dado <cantidad>* para apostar monedas._ 🪙\n_Tiras un dado contra el bot, si hay empate gana la casa._\n_Contra otro usuario: *${usedPrefix}dado @usuario <cantidad>*._`,
    ppt: `_Usa *${usedPrefix}ppt <piedra|papel|tijera> <cantidad>* para apostar monedas._ 🪙\n_Contra otro usuario: *${usedPrefix}ppt @usuario <cantidad>*._`
  }

  // Elección + cantidad (el dado solo lleva cantidad)
  const eleccion = cmd === 'dado' ? null : (args[0] || '').toLowerCase()
  const cantidad = Number(cmd === 'dado' ? args[0] : args[1])

  // Valida la elección según el juego
  const opciones = { cf: ['cara', 'sello'], ruleta: ['rojo', 'negro', 'verde'], ppt: ['piedra', 'papel', 'tijera'] }[cmd]
  if (opciones && !opciones.includes(eleccion)) return m.reply(uso[cmd])

  // Sin cantidad: se muestra cómo se usa el comando (incluye cómo retar a otro usuario)
  if ((cmd === 'dado' ? args[0] : args[1]) === undefined) return m.reply(uso[cmd])
  // Solo números enteros: con decimales (ej. 300.5) el saldo quedaría con monedas partidas
  if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para apostar._')
  if (cantidad < apuestaMinima) return m.reply(`_La apuesta mínima es de *${apuestaMinima}* monedas._`)

  if (user.coins < cantidad) {
    return m.reply(`_No tienes suficientes monedas para apostar *${cantidad}*._ 🪙\n\n_Tu saldo actual es de: *${user.coins}* monedas._ 💰`)
  }

  user.coins -= cantidad
  let premio = 0
  let titulo, ancho, detalle
  let gif // nombre del archivo en storage/gifs

  // ======================
  // CARA O SELLO (45% de ganar)
  // ======================
  if (cmd === 'cf') {
    const gana = Math.random() < 0.45
    const salio = gana ? eleccion : (eleccion === 'cara' ? 'sello' : 'cara')
    if (gana) premio = cantidad * 2

    titulo = '  🪙 *「 CARA/SELLO 」* 🪙'
    ancho = 17
    detalle = [`  *ESCOGISTE: _${eleccion}._*`, `  *CAYÓ: _${salio}._*`]
    gif = `cf-${salio}`
  }

  // ======================
  // RULETA (0 verde, 1-7 rojo, 8-14 negro)
  // ======================
  if (cmd === 'ruleta') {
    const numero = rand(0, 14)
    const color = numero === 0 ? 'verde' : numero <= 7 ? 'rojo' : 'negro'
    const emoji = { verde: '🟢', rojo: '🔴', negro: '⚫' }[color]
    if (color === eleccion) premio = cantidad * (color === 'verde' ? 14 : 2)

    titulo = '  🎡 *「 RULETA 」* 🎡'
    ancho = 16
    detalle = [`  *APOSTASTE A: _${eleccion}._*`, `  *CAYÓ EN: _${emoji} ${numero}_.*`]
    gif = `ruleta-${numero}`
  }

  // ======================
  // DADOS (un dado cada uno; si empatan gana la casa)
  // ======================
  if (cmd === 'dado') {
    const tu = rand(1, 6)
    const bot = rand(1, 6)
    if (tu > bot) premio = cantidad * 2

    titulo = '   🎲 *「 DADOS 」* 🎲'
    ancho = 15
    detalle = [`      _Tú:  *${tu}*_ ┃ _Bot:  *${bot}*_`]
    gif = `dado-${tu}-${bot}`
  }

  // ======================
  // PIEDRA, PAPEL O TIJERA (solo emojis)
  // ======================
  if (cmd === 'ppt') {
    const emojis = { piedra: '🪨', papel: '📄', tijera: '✂️' }
    const botElige = ['piedra', 'papel', 'tijera'][rand(0, 2)]
    const gana = (eleccion === 'piedra' && botElige === 'tijera') ||
                 (eleccion === 'papel' && botElige === 'piedra') ||
                 (eleccion === 'tijera' && botElige === 'papel')

    if (eleccion === botElige) premio = cantidad // empate: devuelve la apuesta
    else if (gana) premio = cantidad * 2

    titulo = '   ✊ *「 PPT 」* ✌️'
    ancho = 13
    detalle = [`   _Tú: ${emojis[eleccion]}_ ┃ _Bot: ${emojis[botElige]}_`]
    gif = `ppt-${eleccion}-${botElige}`
  }

  user.coins += premio
  user.exp += economia.expApuesta

  // Con GIF: el gif solo y debajo solo el resultado. Sin GIF (gifs desactivados o sin archivo): la caja completa.
  const corto = `${lineaResultado(cantidad, premio)}\n${lineaSaldo(user.coins)}`
  const completo = `${caja(titulo, detalle, ancho)}\n${corto}`

  await m.react('🎰')
  return sendResult(conn, m, gif, corto, { wait: esperaGif[cmd], fallback: completo })
}

handler.help = ['cf <cara|sello> <cantidad>', 'ruleta <color> <cantidad>', 'dado <cantidad>', 'ppt <opción> <cantidad>']
handler.tags = ['economia']
handler.command = Object.keys(aliasJuegos)
handler.registered = true
handler.exp = 0

export default handler