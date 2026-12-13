import { tag, leerDatos } from '../../lib/simple.js'
import { normalizeJid } from '../../lib/helpers/jid.js'
import { caja } from '../../lib/helpers/caja.js'
import { economia } from '../../lib/economy.js'

const minimo = 2
const maximo = 10
const minLetras = 3
const iniciales = 'abcdefghijlmnoprstv'

const palabras = {
  unirse: ['unirse', 'unirme', 'entrar', 'unir', 'jugar', 'join'],
  empezar: ['empezar', 'iniciar', 'comenzar', 'arrancar', 'start'],
  salir: ['salir', 'salirme', 'irme', 'abandonar', 'leave'],
  terminar: ['terminar', 'cancelar', 'acabar', 'parar', 'stop', 'cerrar'],
  ayuda: ['ayuda', 'help', 'reglas', 'info']
}

const respuestasSala = {
  unirse: ['unirme', 'unirse', 'me uno', 'yo', 'entro', 'entrar'],
  empezar: palabras.empezar
}

const sinCitar = {
  unirse: ['unirme', 'unirse', 'me uno', 'entro', 'entrar'],
  empezar: palabras.empezar
}

const partidas = new Map()
global.juegosPrivados ??= {}
global.juegosPrivados.encadenadas = partidas
global.nombresJuegos ??= {}
global.nombresJuegos.encadenadas = 'a las palabras encadenadas'

const limpiar = s => String(s ?? '').toLowerCase().trim().replace(/ñ/g, '\u0000')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ').replace(/\s+/g, ' ')
const actual = p => p.vivos[p.turno]
const tiempoTurno = p => economia.encadenadas.turnos[Math.min(p.ronda, economia.encadenadas.turnos.length) - 1]
const segundos = p => tiempoTurno(p) / 1000
const mencionados = (p, texto) => p.vistos.filter(j => texto.includes(tag(j)))
const vivas = p => partidas.get(p.chat) === p
const alGrupo = '- _El resultado sale en el grupo cuando termine la partida._ 📊'

let diccionario
let fechaDiccionario
function existe(palabra) {
  const lista = leerDatos('game/chain', [])
  if (lista !== fechaDiccionario) {
    fechaDiccionario = lista
    diccionario = new Set(lista)
  }
  return diccionario.has(palabra)
}

function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
  }
  return lista
}

function buscar(m) {
  const ids = [m.sender, m.key?.remoteJid, m.key?.remoteJidAlt, m.key?.participant, m.key?.participantAlt].map(normalizeJid).filter(Boolean)
  for (const p of partidas.values()) {
    const jugador = p.jugadores.find(j => ids.includes(j))
    if (jugador) return { p, jugador }
  }
  return {}
}

function enOtroJuego(m) {
  const ids = [m.sender, m.key?.remoteJid, m.key?.remoteJidAlt, m.key?.participant, m.key?.participantAlt].map(normalizeJid).filter(Boolean)
  return Object.entries(global.juegosPrivados).find(([juego, mapa]) => juego !== 'encadenadas' && [...mapa.values()].some(p => p.estado !== 'terminada' && p.jugadores.some(j => ids.includes(j))))?.[0]
}

function conMenciones(m) {
  const reply = m.reply
  m.reply = (texto, extra = {}) => {
    const conocidos = [m.sender, ...[...partidas.values()].flatMap(p => p.vistos)]
    return reply(texto, { mentions: [...new Set(conocidos)].filter(j => String(texto).includes(tag(j))), ...extra })
  }
}

const decirGrupo = (conn, p, texto) =>
  conn.sendMessage(p.chat, { text: texto, mentions: mencionados(p, texto) }).catch(e => console.error('❌ encadenadas:', e.message))

async function privado(conn, p, jugador, texto) {
  try {
    await conn.sendMessage(jugador, { text: texto, mentions: mencionados(p, texto) })
    return true
  } catch (e) {
    console.error('❌ encadenadas:', e.message)
    await decirGrupo(conn, p, `_No le pude escribir por privado a ${tag(jugador)}, que me escriba algo por privado para poder jugar._ 📩`)
    return false
  }
}

const juntar = bloques => bloques.filter(Boolean).join('\n\n')

const aTodos = (conn, p, bloques, extra = []) => Promise.all([...p.vivos, ...extra].map(j => {
  const texto = juntar(typeof bloques === 'function' ? bloques(j) : bloques)
  return texto ? privado(conn, p, j, texto) : null
}))

const lineaTurno = (p, j) => j === actual(p)
  ? `- _*¡Te toca!* Escribe una palabra que empiece con la letra ${p.letra.toUpperCase()}._ ✍️`
  : `- _Ahora le toca a *${tag(actual(p))}*._ ⏳`

function sala(p, encabezado = '') {
  const llena = p.jugadores.length >= maximo
  const pie = llena
    ? [`_Sala llena, ${tag(p.creador)} la arranca escribiendo *empezar*._`]
    : [`_Únete escribiendo *me uno*, pueden jugar de ${minimo} a ${maximo}._`, `_${tag(p.creador)} la arranca escribiendo *empezar*._`]
  if (p.jugadores.length === 1) pie.push('_Las palabras se escriben por privado, allá les llega todo._')
  if (p.jugadores.length === 1) pie.push(`_El que gane se lleva *${economia.encadenadas.monedasPorJugador}* monedas por cada jugador._ 🪙`)
  const partes = [
    encabezado && '- ' + encabezado,
    p.jugadores.length > 1 && p.jugadores.map((j, i) => `- _${i + 1}. ${tag(j)}_${j === p.creador ? ' 👑' : ''}`).join('\n'),
    pie.map(l => '- ' + l).join('\n')
  ]
  return partes.filter(Boolean).join('\n\n')
}

const panel = (usedPrefix, command) => `${caja(' 🔗 *「 PALABRAS ENCADENADAS 」* 🔗', [
  ` _${usedPrefix + command} → abrir una sala._`,
  ' _me uno → unirte a la sala._',
  ` _${usedPrefix + command} salir → salirte._`,
  ` _${usedPrefix + command} terminar → cancelarla._`
], 18)}
- _En tu turno escríbeme por privado una palabra que empiece con la letra que toca. La siguiente letra es la última de tu palabra._ 🔗
- _Quedas eliminado si se te acaba el tiempo, si la palabra no existe, si ya se usó o si no empieza con la letra. El último que quede gana._ 🏆`

const guardarSala = (p, enviado) => {
  if (p && enviado?.key?.id) p.salas.add(enviado.key.id)
  return enviado
}

function cerrar(p) {
  clearTimeout(p.timer)
  p.estado = 'terminada'
  if (partidas.get(p.chat) === p) partidas.delete(p.chat)
}

function programarSala(conn, p) {
  clearTimeout(p.timer)
  p.timer = setTimeout(() => {
    if (!vivas(p) || p.estado !== 'sala') return
    cerrar(p)
    decirGrupo(conn, p, '_Se cerró la sala de palabras encadenadas porque nadie la arrancó._ ⏰')
  }, economia.encadenadas.sala)
}

function reloj(conn, p, tiempo = tiempoTurno(p)) {
  clearTimeout(p.timer)
  const vuelta = ++p.reloj
  p.timer = setTimeout(() => {
    if (!vivas(p) || p.reloj !== vuelta) return
    const jugador = actual(p)
    eliminar(conn, p, jugador, [`- _*${tag(jugador)}* no puso su palabra a tiempo y quedó eliminado._ ⏰`]).catch(e => console.error('❌ encadenadas:', e.message))
  }, tiempo)
}

function pasarTurno(p, siguiente) {
  if (siguiente < p.vivos.length) {
    p.turno = siguiente
    return null
  }
  const antes = segundos(p)
  p.turno = 0
  p.ronda++
  return segundos(p) < antes ? `- _Ronda *${p.ronda}*: ahora tienen *${segundos(p)}* segundos por turno._ ⏳` : null
}

function premio(p, jugador) {
  const u = global.db.data.users[jugador]
  if (!u?.registered) return `- _No está registrado, así que se queda sin premio. Se puede registrar con *${p.usedPrefix}reg*._`
  const monedas = economia.encadenadas.monedasPorJugador * p.jugadores.length
  u.coins += monedas
  u.exp += economia.encadenadas.exp
  return `- _Se lleva *${monedas}* monedas y *${economia.encadenadas.exp}* XP._ 🪙`
}

const sinPropio = (bloques, j, autor) => j === autor ? bloques.filter(b => !b?.includes(' escribió: ')) : bloques

async function ganar(conn, p, bloques, autor, extra = []) {
  const ganador = p.vivos[0]
  cerrar(p)
  await aTodos(conn, p, j => [...sinPropio(bloques, j, autor), `- _Se acabó la partida, ganó *${tag(ganador)}*. El resultado está en el grupo._ 🏁`], extra)
  const ultimas = p.cadena.slice(-5).map(e => e.palabra.toUpperCase()).join(' → ')
  return decirGrupo(conn, p, [
    `- _*¡${tag(ganador)}* ganó las palabras encadenadas!_ 🏆`,
    premio(p, ganador),
    p.cadena.length ? `- _La cadena llegó a *${p.cadena.length}* ${p.cadena.length === 1 ? 'palabra' : 'palabras'}${p.cadena.length > 5 ? ', las últimas fueron' : ''}: ${ultimas}._ 🔗` : '- _Nadie alcanzó a poner una palabra._ 🔗'
  ].join('\n'))
}

async function eliminar(conn, p, jugador, bloques, autor = null) {
  const indice = p.vivos.indexOf(jugador)
  if (indice < 0) return
  p.vivos.splice(indice, 1)
  if (p.vivos.length === 1) return ganar(conn, p, bloques, autor, [jugador])
  const ronda = pasarTurno(p, indice)
  reloj(conn, p)
  await privado(conn, p, jugador, juntar([...sinPropio(bloques, jugador, autor), alGrupo]))
  return aTodos(conn, p, j => [...sinPropio(bloques, j, autor), ronda, lineaTurno(p, j)])
}

function motivo(p, palabra) {
  const P = `*${palabra.toUpperCase()}*`
  if (palabra[0] !== p.letra) return `${P} no empieza con la letra *${p.letra.toUpperCase()}*`
  if (p.usadas.has(palabra)) return `${P} ya se usó en esta partida`
  if (!existe(palabra)) return `${P} no está en mi lista de palabras`
  return null
}

async function jugar(conn, m, p, jugador) {
  const texto = m.text.trim()
  const palabra = limpiar(texto)
  if (!/^[a-zñ]+$/.test(palabra) || palabra.length > 25) return false
  if (actual(p) !== jugador) {
    await m.reply(`_Todavía no te toca, le toca a *${tag(actual(p))}*._ ⏳`)
    return true
  }
  if (palabra.length < minLetras) {
    await m.reply(`_La palabra tiene que tener mínimo *${minLetras}* letras, escribe otra._ ✍️`)
    return true
  }
  const escribio = `- _*${tag(jugador)}* escribió: *${texto}*_ 💬`
  const fallo = motivo(p, palabra)
  if (fallo) {
    await eliminar(conn, p, jugador, [escribio, `- _${fallo}, así que *${tag(jugador)}* quedó eliminado._ 💀`], jugador)
    return true
  }
  m.react?.('✅')
  p.usadas.add(palabra)
  p.cadena.push({ palabra, jugador })
  p.letra = palabra.at(-1)
  const ronda = pasarTurno(p, p.turno + 1)
  reloj(conn, p)
  await aTodos(conn, p, j => [...sinPropio([escribio], j, jugador), ronda, lineaTurno(p, j)])
  return true
}

async function entrar(conn, m, p, suya, usedPrefix, command) {
  const otro = suya ? null : enOtroJuego(m)
  if (otro) return m.reply(`_Ya estás jugando ${global.nombresJuegos[otro]}, termina esa partida o sal con *${usedPrefix + otro} salir* para entrar a las palabras encadenadas._ 🎮`)
  if (p?.estado === 'jugando') {
    return m.reply(suya === p ? '_Ya estás jugando, la partida va por privado._ 📩' : '_Ya hay una partida de palabras encadenadas en curso en este grupo, espera a que se termine para entrar en la próxima._')
  }
  if (suya && suya !== p) return m.reply('_Ya estás en una partida de palabras encadenadas en otro grupo, termina esa para poder entrar a otra._')
  if (!p) {
    const nueva = {
      chat: m.chat, usedPrefix, command, creador: m.sender, jugadores: [m.sender], vivos: [], vistos: [m.sender], estado: 'sala',
      salas: new Set(), letra: '', usadas: new Set(), cadena: [], turno: 0, ronda: 1, reloj: 0, timer: null
    }
    programarSala(conn, nueva)
    partidas.set(m.chat, nueva)
    return guardarSala(nueva, await m.reply(sala(nueva, `_*${tag(m.sender)}* abrió una sala de palabras encadenadas._ 🔗`)))
  }
  if (suya === p) return guardarSala(p, await m.reply(sala(p)))
  if (p.jugadores.length >= maximo) return m.reply(`_¡Sala llena! el límite es de ${maximo} jugadores._`)
  p.jugadores.push(m.sender)
  if (!p.vistos.includes(m.sender)) p.vistos.push(m.sender)
  programarSala(conn, p)
  return guardarSala(p, await m.reply(sala(p, `_*${tag(m.sender)}* se unió a la sala de palabras encadenadas._ 🔗`)))
}

async function empezar(conn, m, p, { isAdmin, isOwner }) {
  if (!p) return m.reply('_¡No hay ninguna sala de palabras encadenadas abierta!_')
  if (p.estado === 'jugando') return m.reply('_¡La partida ya estaba empezada!_')
  if (m.sender !== p.creador && !isAdmin && !isOwner) return m.reply(`_¡Solo ${tag(p.creador)} o los admins pueden arrancar la partida!_`)
  if (p.jugadores.length < minimo) return m.reply(`_¡Falta gente! se necesitan al menos ${minimo} jugadores para empezar._`)

  p.estado = 'jugando'
  p.vivos = barajar([...p.jugadores])
  p.jugadores = [...p.vivos]
  p.letra = iniciales[Math.floor(Math.random() * iniciales.length)]
  reloj(conn, p, economia.encadenadas.primerTurno)

  await decirGrupo(conn, p, '- _*¡Empezaron las palabras encadenadas!*_ 🔗\n- _Les escribí por privado, desde allá se juega._ 📩')
  const premioTexto = `- _El que gane se lleva *${economia.encadenadas.monedasPorJugador * p.jugadores.length}* monedas._ 🪙`
  return aTodos(conn, p, j => [
    [
      '- _*¡Empezaron las palabras encadenadas!*_ 🔗',
      '- _La siguiente letra es la última de cada palabra._ 🔤',
      `- _Tienen *${segundos(p)}* segundos por turno y el tiempo baja cada ronda. El primero tiene *${economia.encadenadas.primerTurno / 1000}*._ ⏳`,
      '- _Quedas eliminado si se te acaba el tiempo o si pones una palabra que no existe, que ya se usó o que no empieza con la letra._ 💀',
      premioTexto
    ].join('\n'),
    ['- _Orden:_', ...p.vivos.map((x, i) => `- _${i + 1}. ${tag(x)}_`)].join('\n'),
    lineaTurno(p, j)
  ])
}

async function terminar(conn, m, p, { isAdmin, isOwner }) {
  if (!p) return m.reply('_¡No hay ninguna partida de palabras encadenadas en este grupo!_')
  if (m.sender !== p.creador && !isAdmin && !isOwner) return m.reply(`_¡Solo ${tag(p.creador)} o los admins pueden cancelar la partida!_`)
  const eraSala = p.estado === 'sala'
  cerrar(p)
  if (eraSala) return m.reply('_¡Se cerró la sala de palabras encadenadas!_')
  await m.reply('_¡Se canceló la partida de palabras encadenadas! Esta vez no hay premio._')
  return aTodos(conn, p, ['_¡Se canceló la partida de palabras encadenadas en el grupo! Esta vez no hay premio._ 🛑'])
}

async function salir(conn, m, p, jugador) {
  if (!m.isGroup || m.chat !== p.chat) await m.reply('_Listo, abandonaste las palabras encadenadas._')
  if (p.estado === 'jugando') {
    if (!p.vivos.includes(jugador)) return
    const aviso = [`- _*${tag(jugador)}* abandonó la partida._ 🏃`]
    if (actual(p) === jugador) return eliminar(conn, p, jugador, aviso, jugador)
    const turno = actual(p)
    p.vivos.splice(p.vivos.indexOf(jugador), 1)
    if (p.vivos.length === 1) return ganar(conn, p, aviso, jugador)
    p.turno = p.vivos.indexOf(turno)
    return aTodos(conn, p, j => [...aviso, lineaTurno(p, j)])
  }
  p.jugadores.splice(p.jugadores.indexOf(jugador), 1)
  if (!p.jugadores.length) {
    cerrar(p)
    return decirGrupo(conn, p, `_*${tag(jugador)}* abandonó la sala de palabras encadenadas y quedó vacía, así que la cerré._`)
  }
  if (p.creador === jugador) p.creador = p.jugadores[0]
  return guardarSala(p, await decirGrupo(conn, p, sala(p, `_*${tag(jugador)}* abandonó la sala._`)))
}

async function responderSala(conn, m) {
  const p = partidas.get(m.chat)
  if (!p || p.estado !== 'sala') return false
  const id = m.quoted?.key?.id
  const citado = Boolean(id && m.quoted.key.fromMe && p.salas.has(id))
  const op = limpiar(m.text).replace(/[^a-z0-9ñ ]/g, '').trim()
  const lista = citado ? respuestasSala : sinCitar
  const accion = Object.keys(lista).find(k => lista[k].includes(op))
  if (!accion) return false
  if (!citado) {
    if (accion === 'empezar' && m.sender !== p.creador && !m.isAdmin && !m.isOwner) return false
    if (accion === 'unirse' && buscar(m).p) return false
  }
  conMenciones(m)
  if (accion === 'empezar') await empezar(conn, m, p, { isAdmin: m.isAdmin, isOwner: m.isOwner })
  else await entrar(conn, m, p, buscar(m).p, p.usedPrefix, p.command)
  return true
}

let handler = async (m, { conn, args, usedPrefix, command, isAdmin, isOwner }) => {
  conMenciones(m)
  const op = limpiar(args[0])
  const { p: suya, jugador } = buscar(m)

  if (!m.isGroup) {
    if (suya && palabras.salir.includes(op)) return salir(conn, m, suya, jugador)
    if (suya?.estado === 'jugando') return m.reply('_Escríbeme tu palabra aquí cuando te toque, sin el comando._ ✍️')
    return m.reply(`_Las palabras encadenadas se arman en un grupo: escribe *${usedPrefix + command}* allá._`)
  }

  const p = partidas.get(m.chat)
  if (palabras.ayuda.includes(op)) return m.reply(panel(usedPrefix, command))
  if (palabras.terminar.includes(op)) return terminar(conn, m, p, { isAdmin, isOwner })
  if (palabras.salir.includes(op)) return suya ? salir(conn, m, suya, jugador) : m.reply('_¡No estás en ninguna partida de palabras encadenadas!_')
  if (!op || palabras.unirse.includes(op)) {
    if (p?.estado === 'sala') {
      if (m.sender === p.creador) return m.reply('_Ya tienes una sala de palabras encadenadas abierta, arráncala escribiendo *empezar*._')
      if (suya === p) return m.reply(`_Ya estás en la sala, falta que ${tag(p.creador)} la arranque escribiendo *empezar*._`)
      return m.reply('_Ya hay una sala de palabras encadenadas abierta, escribe *me uno* para entrar. Para abrir otra hay que esperar a que esta partida termine._')
    }
    return entrar(conn, m, p, suya, usedPrefix, command)
  }
  return m.reply(panel(usedPrefix, command))
}

handler.before = async (m, { conn }) => {
  if (!partidas.size || m.fromMe || !m.text) return false
  if (m.isGroup) return responderSala(conn, m)
  if (global.config.prefixes.some(x => m.text.trim().startsWith(x))) return false
  const { p, jugador } = buscar(m)
  if (!p || p.estado !== 'jugando' || !p.vivos.includes(jugador)) return false
  conMenciones(m)
  return jugar(conn, m, p, jugador)
}

handler.command = ['encadenadas', 'cadena']
handler.registered = false
handler.allowPrivate = true
handler.exp = 0

export default handler
