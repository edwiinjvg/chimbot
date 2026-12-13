import sharp from 'sharp'
import { tag, pick, formatTime, registrarRespondedor, pendienteDe, nombreDe } from '../../lib/simple.js'
import { caja, separador } from '../../lib/helpers/caja.js'
import { economia } from '../../lib/economy.js'
import { buscarRival } from '../../lib/pvp.js'

const lineasGanadoras = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
]

const tableroVacio = () => Array(9).fill(null)
const libres = t => t.flatMap((v, i) => (v ? [] : [i]))
const lleno = t => libres(t).length === 0
const otra = marca => (marca === 'X' ? 'O' : 'X')

function ganador(t) {
  for (const linea of lineasGanadoras) {
    const [a, b, c] = linea
    if (t[a] && t[a] === t[b] && t[a] === t[c]) return { marca: t[a], linea }
  }
  return null
}

const alAzar = arr => arr[Math.floor(Math.random() * arr.length)]

function casillaGanadora(t, marca) {
  for (const i of libres(t)) {
    t[i] = marca
    const gana = ganador(t)?.marca === marca
    t[i] = null
    if (gana) return i
  }
  return -1
}

function jugadaBot(tablero, marca) {
  const t = [...tablero]
  const gana = casillaGanadora(t, marca)
  if (gana >= 0) return gana
  const bloquea = casillaGanadora(t, otra(marca))
  if (bloquea >= 0) return bloquea
  return alAzar(libres(t))
}

const tiempoReto = 60 * 1000
const botId = 'bot'
const marcas = { X: '❌', O: '⭕' }
const numeros = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣']

const partidas = new Map()
const retos = new Map()
let contador = 0

const users = () => global.db.data.users
const nombre = jid => (jid === botId ? global.config.bot.name : tag(jid))
const humanos = p => p.jugadores.filter(j => j !== botId)
const contraElBot = p => p.jugadores.includes(botId)
const marcaActual = p => (p.turno === 0 ? 'X' : 'O')
const decir = (sock, chat, text, mentions = [], quoted) =>
  sock.sendMessage(chat, { text, mentions: mentions.filter(j => j !== botId) }, quoted ? { quoted } : {})

const partidaDe = jid => [...partidas.values()].find(p => p.jugadores.includes(jid))
const retoDe = jid => [...retos.values()].find(r => r.retador === jid || r.rival === jid)

const hayRetoPendiente = jid => [...retos.values()].some(r => r.rival === jid)

function dibujar(p) {
  const [x, o] = p.jugadores
  const fila = f => '   ' + [0, 1, 2].map(c => {
    const i = f * 3 + c
    return p.tablero[i] ? marcas[p.tablero[i]] : numeros[i]
  }).join('  ')

  return caja(null, [`  _${nombre(x)}_ → ❌`, `  _${nombre(o)}_ → ⭕`, separador, fila(0), fila(1), fila(2)], 14)
}

const fuente = 'Arial, Helvetica, sans-serif'
const tinta = '#222222'
const colorMarca = { X: '#e03131', O: '#1971c2' }
const verde = '#2f9e44'
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const corto = t => (t.length > 16 ? t.slice(0, 15) + '…' : t)
const apodo = (p, i) => (p.jugadores[i] === botId ? global.config.bot.name : '@' + corto(p.nombres?.[i] || tag(p.jugadores[i]).slice(1)))

function trazo(marca, cx, cy, r, grosor) {
  if (marca === 'X') return `<path d="M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}" stroke="${colorMarca.X}" stroke-width="${grosor}" stroke-linecap="round"/>`
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colorMarca.O}" stroke-width="${grosor}"/>`
}

async function medir(t) {
  try {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="60"><rect width="100%" height="100%" fill="#ffffff"/><text x="10" y="44" font-family="${fuente}" font-size="30" font-weight="bold" fill="#000000">${esc(t)}</text></svg>`
    const { info } = await sharp(Buffer.from(svg)).trim().toBuffer({ resolveWithObject: true })
    return info.width
  } catch {
    return [...t].length * 17
  }
}

async function imagen(p, estado) {
  const ancho = 1000
  const alto = 960
  const celda = 210
  const bx = (ancho - celda * 3) / 2
  const by = 170
  const centro = i => [bx + (i % 3) * celda + celda / 2, by + Math.floor(i / 3) * celda + celda / 2]
  const g = ganador(p.tablero)
  const sub = estado?.texto || `Turno de ${apodo(p, p.turno)}`
  const colorSub = estado?.color || '#e8590c'
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="#ffffff"/>`
  svg += `<rect x="16" y="16" width="${ancho - 32}" height="${alto - 32}" rx="18" fill="none" stroke="#d5d8dc" stroke-width="14"/>`
  svg += `<text x="500" y="82" font-family="${fuente}" font-size="46" font-weight="bold" text-anchor="middle" fill="${tinta}">TRES EN RAYA</text>`
  svg += `<text x="500" y="124" font-family="${fuente}" font-size="28" font-weight="bold" text-anchor="middle" fill="${colorSub}">${esc(sub)}</text>`
  for (const k of [1, 2]) {
    svg += `<line x1="${bx + k * celda}" y1="${by + 12}" x2="${bx + k * celda}" y2="${by + 3 * celda - 12}" stroke="${tinta}" stroke-width="10" stroke-linecap="round"/>`
    svg += `<line x1="${bx + 12}" y1="${by + k * celda}" x2="${bx + 3 * celda - 12}" y2="${by + k * celda}" stroke="${tinta}" stroke-width="10" stroke-linecap="round"/>`
  }
  p.tablero.forEach((v, i) => {
    const [cx, cy] = centro(i)
    if (v) svg += trazo(v, cx, cy, 62, 18)
    else if (!g) svg += `<text x="${cx}" y="${cy + 26}" font-family="${fuente}" font-size="72" font-weight="bold" text-anchor="middle" fill="#bcc3ca">${i + 1}</text>`
  })
  if (g) {
    const [x1, y1] = centro(g.linea[0])
    const [x2, y2] = centro(g.linea[2])
    const dx = (x2 - x1) * 0.2
    const dy = (y2 - y1) * 0.2
    svg += `<line x1="${x1 - dx}" y1="${y1 - dy}" x2="${x2 + dx}" y2="${y2 + dy}" stroke="${tinta}" stroke-width="16" stroke-linecap="round" opacity="0.8"/>`
  }
  const ly = by + 3 * celda + 80
  const lado = [0, 1].map(i => `${apodo(p, i)}`)
  const anchos = await Promise.all(lado.map(medir))
  const bloque = i => 54 + anchos[i]
  const sep = 70
  let x = (ancho - (bloque(0) + sep + bloque(1))) / 2
  ;[0, 1].forEach(i => {
    const marca = i === 0 ? 'X' : 'O'
    svg += trazo(marca, x + 20, ly - 10, 17, 7)
    svg += `<text x="${x + 54}" y="${ly}" font-family="${fuente}" font-size="30" font-weight="bold" fill="${tinta}">${esc(lado[i])}</text>`
    x += bloque(i) + sep
  })
  svg += '</svg>'
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer()
}

async function mandar(sock, p, lineas, quoted, estado) {
  const texto = lineas.join('\n')
  const mentions = p.jugadores.filter(j => j !== botId)
  let enviado
  try {
    enviado = await sock.sendMessage(p.chat, { image: await imagen(p, estado), caption: texto, mentions }, quoted ? { quoted } : {})
  } catch (e) {
    console.error('❌ ttt: no se pudo dibujar,', e.message)
    enviado = await sock.sendMessage(p.chat, { text: `${dibujar(p)}\n${texto}`, mentions }, quoted ? { quoted } : {})
  }
  if (enviado?.key) {
    if (p.anterior) sock.sendMessage(p.chat, { delete: p.anterior }).catch(() => {})
    p.anterior = enviado.key
  }
  return enviado
}

const lineaTurno = p =>
  `- _*${nombre(p.jugadores[p.turno])}* escribe un número del *1* al *9*._`

function crearPartida({ chat, jugadores, apuesta = 0 }) {
  return { id: ++contador, chat, jugadores, tablero: tableroVacio(), turno: 0, apuesta, timer: null }
}

function programar(sock, p) {
  clearTimeout(p.timer)
  p.timer = setTimeout(() => agotado(sock, p), economia.ttt.turno)
}

async function empezar(sock, p, quoted) {
  p.nombres = p.jugadores.map(j => (j === botId ? null : nombreDe(sock, quoted, j)))
  partidas.set(p.id, p)
  programar(sock, p)

  const lineas = [
    lineaTurno(p),
    `- _${contraElBot(p) ? 'Tienes' : 'Tienen'} *${economia.ttt.turno / 1000}* segundos por turno._ ⏳`
  ]
  if (p.apuesta) lineas.push(`- _Apuesta: *${p.apuesta}* monedas cada uno._ 💰`)
  if (contraElBot(p)) lineas.push(`- _Premio: *${economia.ttt.bot}* monedas si le ganas._ 🤖`)

  return mandar(sock, p, lineas, quoted)
}

const cerrar = p => {
  clearTimeout(p.timer)
  partidas.delete(p.id)
}

function premioBot(user) {
  const t = economia.ttt
  const espera = t.botEspera - (Date.now() - (user.lastTtt || 0))
  if (espera > 0) return `- _Sin premio por ahora, podrás ganar monedas contra el bot en *${formatTime(espera)}*._ ⏳`

  const monedas = t.bot
  user.coins += monedas
  user.exp += t.expBot
  user.lastTtt = Date.now()
  return `- _¡Ganaste *${monedas}* monedas!_ 🪙`
}

function resolver(p, ganadorJid) {
  cerrar(p)
  const u = users(p.chat)
  const [uno, dos] = humanos(p)

  if (!dos) {
    if (ganadorJid === botId) return [`- _*${nombre(botId)}* te ganó, ¡suerte para la próxima!_ 🤖`]
    if (ganadorJid === null) return ['- _¡Empate!_ 😐']
    return [`- _¡Le ganaste a *${nombre(botId)}*!_ 🏆`, premioBot(u[uno])]
  }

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

  return mandar(sock, p, [`- _*${tag(perdedor)}* no jugó a tiempo._ ⏰`, ...lineas], null, { texto: `${apodo(p, p.jugadores.indexOf(perdedor))} no jugó a tiempo`, color: colorMarca.X })
}

function reembolsarHuerfana(user, jid) {
  const n = user.tttApuesta
  if (!n || partidaDe(jid)) return 0
  user.tttApuesta = 0
  user.coins += n
  return n
}

function poner(p, casilla) {
  p.tablero[casilla] = marcaActual(p)
  if (ganador(p.tablero)) return { ganador: p.jugadores[p.turno] }
  if (lleno(p.tablero)) return { ganador: null }
  p.turno = 1 - p.turno
  return null
}

async function jugar(sock, m, numero) {
  const p = partidaDe(m.sender)
  if (!p || p.chat !== m.chat) return false

  if (p.jugadores[p.turno] !== m.sender) {
    m.react(global.reacciones?.wait ?? '⏳')
    return true
  }

  const casilla = numero - 1
  if (p.tablero[casilla]) {
    await m.reply('_Esa casilla ya está ocupada, elige otra._ 🚫')
    return true
  }

  let fin = poner(p, casilla)
  if (!fin && p.jugadores[p.turno] === botId) fin = poner(p, jugadaBot(p.tablero, marcaActual(p)))

  if (fin) {
    const lineas = resolver(p, fin.ganador)
    const estado = fin.ganador === null ? { texto: '¡EMPATE!', color: '#495057' } : { texto: `¡GANÓ ${apodo(p, p.jugadores.indexOf(fin.ganador))}!`, color: verde }
    await mandar(sock, p, lineas, m, estado)
    return true
  }

  programar(sock, p)
  await mandar(sock, p, [lineaTurno(p)], m)
  return true
}

async function contraBot(sock, m) {
  if (partidaDe(m.sender)) return m.reply('_Ya estás en una partida de tres en raya._ 🎮')
  if (retoDe(m.sender)) return m.reply('_Tienes un reto pendiente, espera a que lo respondan o caduque._ ⏳')

  return empezar(sock, crearPartida({ chat: m.chat, jugadores: [m.sender, botId] }), m)
}

async function retar(sock, m, { rival, apuesta, usedPrefix }) {
  if (!m.isGroup) return m.reply(global.messages.group)
  if (rival === m.sender) return m.reply('_No puedes retarte a ti mismo, genio._ 🤡')

  const u = users(m.chat)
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
  m.react('⚔️')

  const detalle = apuesta ? ` por *${apuesta}* monedas` : ' (sin apuesta)'
  const enviado = await m.reply(
    `- _*${tag(m.sender)}* retó a *${tag(rival)}* a tres en raya${detalle}._ ⚔️\n\n- _*${tag(rival)}*, tienes 1 minuto para responder a este mensaje con *aceptar* o *rechazar*._`,
    { mentions: [m.sender, rival] }
  )
  reto.mensaje = enviado?.key?.id
  return enviado
}

const cerrarReto = reto => {
  clearTimeout(reto.timer)
  retos.delete(reto.retador)
}

async function aceptar(sock, m) {
  const reto = [...retos.values()].find(r => r.rival === m.sender)
  if (!reto) return m.reply('_No tienes ningún reto pendiente._ 🥺')
  if (m.chat !== reto.chat) return m.reply('_Acepta el reto en el grupo donde te retaron._ 👥')

  const { retador, rival, apuesta } = reto
  const u = users(reto.chat)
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

  const jugadores = pick([[retador, rival], [rival, retador]])
  return empezar(sock, crearPartida({ chat: reto.chat, jugadores, apuesta }), m)
}

async function rechazar(sock, m) {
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

registrarRespondedor('ttt', {
  tiene: hayRetoPendiente,
  esMensaje: (jid, id) => [...retos.values()].some(r => r.rival === jid && r.mensaje === id),
  aceptar: (sock, m) => aceptar(sock, m),
  rechazar: (sock, m) => rechazar(sock, m)
})

const panel = p => `${caja(' ❌ *「 TRES EN RAYA 」* ⭕', [
  ` _${p}ttt *bot* → vs el bot._`,
  separador,
  ` _${p}ttt *@usuario* → vs usuario._`
], 18)}
- _Apuesta contra otro usuario con:_
- _${p}ttt *@usuario 500* (mínimo ${economia.ttt.apuestaMinima})._ ⚔️`

let handler = async (m, { conn, args, usedPrefix }) => {
  const p = usedPrefix
  const limpios = args.filter(a => !a.startsWith('@')).map(a => a.toLowerCase())
  const [opcion] = limpios

  const rival = buscarRival(conn, m)
  if (rival) {
    let apuesta = 0
    if (opcion !== undefined) {
      apuesta = Number(opcion)
      if (!Number.isInteger(apuesta) || apuesta <= 0) {
        return m.reply(`_Escribe *${p}ttt @usuario 500* para apostar o solo *${p}ttt @usuario* para retar._ ⚔️`)
      }
    }
    return retar(conn, m, { rival, apuesta, usedPrefix })
  }

  if (['bot', 'ia'].includes(opcion)) return contraBot(conn, m)

  return m.reply(panel(p))
}

handler.before = async (m, { conn, user }) => {
  if (m.fromMe || !m.text) return false

  const devuelto = reembolsarHuerfana(user, m.sender)
  if (devuelto) await m.reply(`_Se te devolvieron *${devuelto}* monedas de una partida que se cortó cuando el bot se reinició._ 🪙`)

  if (!partidaDe(m.sender)) return false

  const texto = m.text.trim()
  if (/^[1-9]$/.test(texto)) return jugar(conn, m, Number(texto))
  return false
}

handler.command = ['ttt', 'tresenraya', 'tictactoe']
handler.registered = true
handler.allowPrivate = true
handler.exp = 0

export default handler