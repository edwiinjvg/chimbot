import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const maxErrores = 6
const inactividad = 5 * 60 * 1000
const activos = new Map()

const dibujos = [
  ['  +---+', '  |   |', '      |', '      |', '      |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', '      |', '      |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', '  |   |', '      |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', ' /|   |', '      |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', '      |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', ' /    |', '      |', '========='],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', ' / \\  |', '      |', '=========']
]

const normalizar = t => String(t).toLowerCase().trim().replace(/ñ/g, '\u0000')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ')
const soloLetras = t => normalizar(t).replace(/[^a-zñ]/g, '')

const alias = {
  animales: 'animales', animal: 'animales',
  comida: 'comida', comidas: 'comida',
  paises: 'paises', pais: 'paises',
  futbol: 'futbol', futbolistas: 'futbol',
  anime: 'anime', animes: 'anime',
  objetos: 'objetos', objeto: 'objetos', cosas: 'objetos',
  profesiones: 'profesiones', profesion: 'profesiones', trabajos: 'profesiones'
}

function oculta(j) {
  return j.palabra.split(' ').map(p => p.split('').map(c => {
    const n = normalizar(c)
    return /[a-zñ]/.test(n) && !j.letras.has(n) ? '_' : c.toUpperCase()
  }).join(' ')).join('   ')
}

const completa = j => !oculta(j).includes('_')

function tablero(j) {
  const usadas = [...j.letras].sort().join(' ').toUpperCase()
  return `\`\`\`\n${dibujos[j.errores].join('\n')}\n\n${oculta(j)}\n\`\`\`\n- _Categoría: *${j.categoria.nombre}*_ ${j.categoria.emoji}\n- _Fallos: *${j.errores}* de *${maxErrores}*_ 💀${usadas ? `\n- _Letras usadas: *${usadas}*_ 🔤` : ''}`
}

function terminar(j) {
  clearTimeout(j.timer)
  if (activos.get(j.chat) === j) activos.delete(j.chat)
}

function vigilar(conn, j) {
  clearTimeout(j.timer)
  j.timer = setTimeout(() => {
    if (activos.get(j.chat) !== j) return
    activos.delete(j.chat)
    conn.sendMessage(j.chat, { text: `- _El ahorcado se cerró porque nadie siguió jugando._ ⏰\n- _Era *${j.palabra.toUpperCase()}*._ 🪢` }).catch(() => {})
  }, inactividad)
}

let handler = async (m, { conn, text, usedPrefix, command, isAdmin, isOwner }) => {
  const actual = activos.get(m.chat)
  const orden = normalizar(text)
  const categorias = leerDatos('game/hangman', {})

  if (actual) {
    if (/^(parar|rendirse|me rindo|terminar|salir)$/.test(orden)) {
      if (m.sender !== actual.creador && !isAdmin && !isOwner) return m.reply(`_Solo *${tag(actual.creador)}* o los admins pueden terminar el ahorcado._ 🪢`, { mentions: [actual.creador] })
      terminar(actual)
      return m.reply(`- _Ahorcado terminado._ 🏳️\n- _Era *${actual.palabra.toUpperCase()}*._ 🪢`)
    }
    return m.reply(`*Ahorcado* 🪢\n\n${tablero(actual)}\n\n- _Para rendirse: *${usedPrefix + command} parar*_`)
  }

  const disponibles = Object.keys(categorias).filter(k => categorias[k]?.palabras?.length)
  if (!disponibles.length) return m.reply('_No hay palabras guardadas._')
  let clave = orden ? alias[orden] : disponibles[Math.floor(Math.random() * disponibles.length)]
  if (!clave || !disponibles.includes(clave)) {
    const lista = disponibles.map(k => `- _*${usedPrefix + command} ${k}* ${categorias[k].emoji}_`).join('\n')
    return m.reply(`*Categorías del ahorcado* 🪢\n\n${lista}\n\n_O escribe solo *${usedPrefix + command}* para una al azar._`)
  }

  const categoria = categorias[clave]
  const palabra = elegirSinRepetir(`ahorcado:${clave}:${m.chat}`, categoria.palabras)
  const juego = { chat: m.chat, creador: m.sender, palabra, categoria, letras: new Set(), errores: 0 }
  activos.set(m.chat, juego)
  vigilar(conn, juego)
  return m.reply(`*Ahorcado* 🪢\n\n${tablero(juego)}\n\n- _Escriban *una letra* para probarla, o la *palabra completa* si ya la saben._ ✍️\n- _Pierden si fallan *${maxErrores}* veces._ 💀\n- _Premio: *${economia.ahorcado.monedas}* monedas para quien la complete._ 🪙`)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe || !m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const texto = normalizar(m.text)
  const objetivo = soloLetras(juego.palabra)
  const esLetra = /^[a-zñ]$/.test(texto)
  const esPalabra = !esLetra && /^[a-zñ ]+$/.test(texto) && soloLetras(texto).length === objetivo.length && texto.split(/\s+/).length === juego.palabra.split(' ').length
  if (!esLetra && !esPalabra) return false

  const reaccionar = emoji => conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => {})
  vigilar(conn, juego)

  if (esLetra) {
    if (juego.letras.has(texto)) {
      await reaccionar('🔁')
      return true
    }
    juego.letras.add(texto)
    if (!objetivo.includes(texto)) juego.errores++
  } else if (soloLetras(texto) === objetivo) {
    objetivo.split('').forEach(l => juego.letras.add(l))
  } else {
    juego.errores++
  }

  if (completa(juego)) {
    terminar(juego)
    const monedas = economia.ahorcado.monedas
    let premio
    if (user.registered) {
      user.coins += monedas
      premio = `- _Gana *${monedas}* monedas._ 🪙`
    } else {
      premio = '- _No está registrado, no recibe premio._'
    }
    return conn.sendMessage(m.chat, {
      text: `*Ahorcado* 🪢\n\n${tablero(juego)}\n\n- _*¡${tag(m.sender)}* la completó! Era *${juego.palabra.toUpperCase()}*._ 🎉\n${premio}`,
      mentions: [m.sender]
    }, { quoted: m })
  }

  if (juego.errores >= maxErrores) {
    terminar(juego)
    return conn.sendMessage(m.chat, { text: `*Ahorcado* 🪢\n\n${tablero(juego)}\n\n- _¡Lo ahorcaron!_ 💀\n- _Era *${juego.palabra.toUpperCase()}*._ 🪢` }, { quoted: m })
  }

  return conn.sendMessage(m.chat, { text: tablero(juego) }, { quoted: m })
}

handler.command = ['ahorcado', 'hangman']
handler.exp = 0

export default handler
