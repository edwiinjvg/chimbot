import { tag, pick, formatTime } from './simple.js'
import { caja, separador } from './helpers/caja.js'
import { registrarRespondedor, pendienteDe } from './pendientes.js'
import { economia } from './economia.js'
import { tableroVacio, ganador, lleno, jugadaBot } from './helpers/ttt-tablero.js'

// Tres en raya (.ttt): contra el bot (tres niveles) o contra otro jugador, con apuesta opcional.
// Se juega escribiendo un número del 1 al 9 (sin prefijo): lo atiende game-ttt.js con handler.before.
// No hay que rendirse: quien no juega a tiempo pierde (economia.ttt.turno).
// Los valores (tiempos, premios, apuesta mínima) están en economia.ttt (lib/economia.js).
//
// Las apuestas se retienen al empezar (no al final) para que nadie pueda gastar o guardar en el banco
// las monedas a mitad de partida y escapar de pagar. Mientras dura la partida queda anotado en
// user.tttApuesta; si el bot se reinicia a la mitad, reembolsarHuerfana() lo devuelve.

const tiempoReto = 60 * 1000 // para aceptar un reto
const botId = 'bot'             // el "jid" del bot dentro de una partida
const marcas = { X: '❌', O: '⭕' }
const numeros = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣']
const nombresNivel = { facil: 'Fácil', normal: 'Normal', imposible: 'Imposible' }

// Partida: { id, chat, jugadores: [jidX, jidO], tablero, turno: 0 | 1, apuesta, dificultad, timer }
// X siempre es jugadores[0] y empieza. Contra el bot, el jugador es X y el bot es jugadores[1].
const partidas = new Map() // id -> partida
const retos = new Map()    // jid del retador -> { retador, rival, apuesta, chat, timer }
let contador = 0

const users = () => global.db.data.users
const nombre = jid => (jid === botId ? global.config.bot.name : tag(jid))
const humanos = p => p.jugadores.filter(j => j !== botId)
const marcaActual = p => (p.turno === 0 ? 'X' : 'O')
const decir = (sock, chat, text, mentions = [], quoted) =>
  sock.sendMessage(chat, { text, mentions: mentions.filter(j => j !== botId) }, quoted ? { quoted } : {})

export const partidaDe = jid => [...partidas.values()].find(p => p.jugadores.includes(jid))
const retoDe = jid => [...retos.values()].find(r => r.retador === jid || r.rival === jid)

// ¿Tiene este usuario un reto esperando su respuesta?
export const hayRetoPendiente = jid => [...retos.values()].some(r => r.rival === jid)

// ======================
// TABLERO EN TEXTO
// ======================
function dibujar(p) {
  const [x, o] = p.jugadores
  const fila = f => '   ' + [0, 1, 2].map(c => {
    const i = f * 3 + c
    return p.tablero[i] ? marcas[p.tablero[i]] : numeros[i]
  }).join('  ')

  return caja(null, [`  _${nombre(x)}_ → ❌`, `  _${nombre(o)}_ → ⭕`, separador, fila(0), fila(1), fila(2)], 14)
}

const lineaTurno = p =>
  `- _*${nombre(p.jugadores[p.turno])}* escribe un número del *1* al *9*._`

// ======================
// EMPEZAR / TERMINAR
// ======================
function crearPartida({ chat, jugadores, apuesta = 0, dificultad = null }) {
  return { id: ++contador, chat, jugadores, tablero: tableroVacio(), turno: 0, apuesta, dificultad, timer: null }
}

function programar(sock, p) {
  clearTimeout(p.timer)
  p.timer = setTimeout(() => agotado(sock, p), economia.ttt.turno)
}

async function empezar(sock, p, quoted) {
  partidas.set(p.id, p)
  programar(sock, p)

  const lineas = [
    lineaTurno(p),
    `- _${p.dificultad ? 'Tienes' : 'Tienen'} *${economia.ttt.turno / 1000}* segundos por turno._ ⏳`
  ]
  if (p.apuesta) lineas.push(`- _Apuesta: *${p.apuesta}* monedas c/u._ 💰`)
  if (p.dificultad) {
    lineas.push(`- _Nivel *${nombresNivel[p.dificultad]}*: *${economia.ttt.bot[p.dificultad]}* monedas si ganas._ 🤖`)
  }

  return decir(sock, p.chat, `${dibujar(p)}\n${lineas.join('\n')}`, p.jugadores, quoted)
}

const cerrar = p => {
  clearTimeout(p.timer)
  partidas.delete(p.id)
}

// Contra el bot solo se paga si le ganas: un premio por nivel, y una sola vez cada economia.ttt.botEspera (para que no se abuse).
// La espera empieza a contar cuando se paga un premio; perder o empatar no la activa.
function premioBot(user, dificultad) {
  const t = economia.ttt
  const espera = t.botEspera - (Date.now() - (user.lastTtt || 0))
  if (espera > 0) return `- _Sin premio por ahora, podrás ganar monedas contra el bot en *${formatTime(espera)}*._ ⏳`

  const monedas = t.bot[dificultad]
  user.coins += monedas
  user.exp += t.expBot
  user.lastTtt = Date.now()
  return `- _¡Ganaste *${monedas}* monedas!_ 🪙`
}

// Cierra la partida y reparte lo que corresponda. `ganadorJid` es null si hubo empate.
// Devuelve las líneas con el resultado.
function resolver(p, ganadorJid) {
  cerrar(p)
  const u = users()
  const [uno, dos] = humanos(p)

  // Contra el bot
  if (!dos) {
    if (ganadorJid === botId) return [`- _*${nombre(botId)}* te ganó, ¡suerte para la próxima!_ 🤖`]
    if (ganadorJid === null) return ['- _¡Empate!_ 😐']
    return [`- _¡Le ganaste a *${nombre(botId)}*!_ 🏆`, premioBot(u[uno], p.dificultad)]
  }

  // Entre jugadores: se liberan las apuestas retenidas y se paga el bote al ganador
  if (p.apuesta) for (const j of [uno, dos]) u[j].tttApuesta = 0

  if (ganadorJid === null) {
    if (p.apuesta) for (const j of [uno, dos]) u[j].coins += p.apuesta
    return [`- _¡Empate!${p.apuesta ? ' Cada uno recupera su apuesta.' : ''}_ 😐`]
  }

  const bote = p.apuesta * 2
  if (p.apuesta) {
    u[ganadorJid].coins += bote
    u[ganadorJid].exp += economia.expRetoGanado
  }
  return [`- _¡Ganó *${tag(ganadorJid)}*!${p.apuesta ? ` Se lleva *${bote}* monedas.` : ''}_ 🏆`]
}

// Pierde quien no juega a tiempo
async function agotado(sock, p) {
  if (partidas.get(p.id) !== p) return
  const perdedor = p.jugadores[p.turno]

  let lineas
  if (humanos(p).length === 1) {
    cerrar(p)
    lineas = ['- _Partida cancelada, no hay premio._ 🤖']
  } else {
    lineas = resolver(p, p.jugadores.find(j => j !== perdedor))
  }

  return decir(sock, p.chat,
    `${dibujar(p)}\n- _*${tag(perdedor)}* no jugó a tiempo._ ⏰\n${lineas.join('\n')}`,
    p.jugadores)
}

// Si el bot se reinició con una partida apostada a medias, esas monedas quedaron retenidas: se devuelven.
// Devuelve cuántas monedas se devolvieron (0 si no había nada).
export function reembolsarHuerfana(user, jid) {
  const n = user.tttApuesta
  if (!n || partidaDe(jid)) return 0
  user.tttApuesta = 0
  user.coins += n
  return n
}

// ======================
// JUGAR (cada número que escribe un jugador)
// ======================
// Pone la marca del turno actual. Devuelve { ganador } si la partida terminó (ganador null = empate), o null si sigue.
function poner(p, casilla) {
  p.tablero[casilla] = marcaActual(p)
  if (ganador(p.tablero)) return { ganador: p.jugadores[p.turno] }
  if (lleno(p.tablero)) return { ganador: null }
  p.turno = 1 - p.turno
  return null
}

// Devuelve true si el mensaje era una jugada de una partida (para que no se siga procesando)
export async function jugar(sock, m, numero) {
  const p = partidaDe(m.sender)
  if (!p || p.chat !== m.chat) return false

  if (p.jugadores[p.turno] !== m.sender) {
    m.react(global.reacciones?.espera ?? '⏳') // no es su turno
    return true
  }

  const casilla = numero - 1
  if (p.tablero[casilla]) {
    await m.reply('_Esa casilla ya está ocupada, elige otra._ 🚫')
    return true
  }

  // Todo el estado se actualiza antes de enviar nada, así dos mensajes seguidos no se pisan
  let fin = poner(p, casilla)
  if (!fin && p.jugadores[p.turno] === botId) fin = poner(p, jugadaBot(p.tablero, marcaActual(p), p.dificultad))

  if (fin) {
    const lineas = resolver(p, fin.ganador)
    await decir(sock, p.chat, `${dibujar(p)}\n${lineas.join('\n')}`, p.jugadores, m)
    return true
  }

  programar(sock, p)
  await decir(sock, p.chat, `${dibujar(p)}\n${lineaTurno(p)}`, p.jugadores, m)
  return true
}

// ======================
// CONTRA EL botId
// ======================
export async function contraBot(sock, m, { dificultad }) {
  if (partidaDe(m.sender)) return m.reply('_Ya estás en una partida de tres en raya._ 🎮')
  if (retoDe(m.sender)) return m.reply('_Tienes un reto pendiente, espera a que lo respondan o caduque._ ⏳')

  return empezar(sock, crearPartida({ chat: m.chat, jugadores: [m.sender, botId], dificultad }), m)
}

// ======================
// RETAR / ACEPTAR / RECHAZAR (si nadie responde en un minuto, el reto caduca solo)
// ======================
export async function retar(sock, m, { rival, apuesta, usedPrefix }) {
  if (!m.isGroup) return m.reply(global.messages.group)
  if (rival === m.sender) return m.reply('_No puedes retarte a ti mismo, genio._ 🤡')

  const u = users()
  if (!u[rival]?.registered) {
    return m.reply(`_*${tag(rival)}* no está registrado._ 📝`, { mentions: [rival] })
  }

  if (apuesta) {
    const minimo = economia.ttt.apuestaMinima
    if (apuesta < minimo) return m.reply(`_La apuesta mínima es de *${minimo}* monedas._ 🪙`)
    if (u[m.sender].coins < apuesta) {
      return m.reply(`- _No tienes suficientes monedas para apostar *${apuesta}*._ 🪙\n- _Tu saldo actual es de *${u[m.sender].coins}* monedas._ 💰`)
    }
    if (u[rival].coins < apuesta) {
      return m.reply(`_*${tag(rival)}* no tiene suficientes monedas para esa apuesta._ 🪙`, { mentions: [rival] })
    }
  }

  if (partidaDe(m.sender)) return m.reply('_Ya estás en una partida de tres en raya._ 🎮')
  if (partidaDe(rival)) return m.reply(`_*${tag(rival)}* ya está en una partida, espera a que termine._ 🎮`, { mentions: [rival] })
  if (retoDe(m.sender) || retoDe(rival) || pendienteDe(rival)) {
    return m.reply('_Ya hay un reto pendiente con alguno de los dos, espera a que se resuelva._ ⏳')
  }

  const reto = { retador: m.sender, rival, apuesta, chat: m.chat }
  reto.timer = setTimeout(() => expirar(sock, reto), tiempoReto)
  retos.set(m.sender, reto)
  m.react('⚔️') // reto enviado

  const detalle = apuesta ? ` por *${apuesta}* monedas` : ' (sin apuesta)'
  return m.reply(
    `- _*${tag(m.sender)}* retó a *${tag(rival)}* a tres en raya${detalle}._ ⚔️\n\n- _*${tag(rival)}*, tienes 1 minuto para aceptar con *${usedPrefix}aceptar* o rechazar con *${usedPrefix}rechazar*._`,
    { mentions: [m.sender, rival] }
  )
}

const cerrarReto = reto => {
  clearTimeout(reto.timer)
  retos.delete(reto.retador)
}

export async function aceptar(sock, m) {
  const reto = [...retos.values()].find(r => r.rival === m.sender)
  if (!reto) return m.reply('_No tienes ningún reto pendiente._ 🥺')
  if (m.chat !== reto.chat) return m.reply('_Acepta el reto en el grupo donde te retaron._ 👥')

  const { retador, rival, apuesta } = reto
  const u = users()
  cerrarReto(reto)

  if (partidaDe(retador) || partidaDe(rival)) {
    return m.reply('_Alguno de los dos ya está en otra partida, el reto se canceló._ 🎮')
  }
  if (apuesta && (u[retador].coins < apuesta || u[rival].coins < apuesta)) {
    return m.reply('_Uno de los dos ya no tiene suficientes monedas, el reto se canceló._ 🪙')
  }

  if (apuesta) {
    for (const j of [retador, rival]) {
      u[j].coins -= apuesta
      u[j].tttApuesta = apuesta
    }
  }

  // Quién es ❌ (y empieza) se sortea
  const jugadores = pick([[retador, rival], [rival, retador]])
  return empezar(sock, crearPartida({ chat: reto.chat, jugadores, apuesta }), m)
}

export async function rechazar(sock, m) {
  const reto = [...retos.values()].find(r => r.rival === m.sender)
  if (!reto) return m.reply('_No tienes ningún reto pendiente._ 🥺')

  cerrarReto(reto)
  return m.reply(`_*${tag(m.sender)}* rechazó el reto de *${tag(reto.retador)}*._ 🐔`, { mentions: [reto.retador, m.sender] })
}

async function expirar(sock, reto) {
  if (retos.get(reto.retador) !== reto) return
  cerrarReto(reto)
  return decir(sock, reto.chat,
    `_El reto de *${tag(reto.retador)}* a *${tag(reto.rival)}* caducó porque no respondió a tiempo._ ⏰`,
    [reto.retador, reto.rival])
}

// ======================
// .aceptar y .rechazar (los atiende game-pareja.js) le pasan el turno a los retos con esto.
// Se registra al cargar este archivo.
// ======================
registrarRespondedor('ttt', {
  tiene: hayRetoPendiente,
  aceptar: (sock, m) => aceptar(sock, m),
  rechazar: (sock, m) => rechazar(sock, m)
})