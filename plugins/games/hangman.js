import sharp from 'sharp'
import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const maxErrores = 6
const inactividad = 60 * 1000
const activos = new Map()

const ancho = 1000
const alto = 620
const fondo = '#ffffff'
const tiza = '#222222'
const gris = '#495057'
const morado = '#5f3dc4'
const rojo = '#e03131'
const verde = '#2f9e44'
const fuente = 'Arial, Helvetica, sans-serif'

const normalizar = t => String(t).toLowerCase().trim().replace(/ñ/g, '\u0000')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ')
const soloLetras = t => normalizar(t).replace(/[^a-zñ]/g, '')
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const alias = {
  animales: 'animales', animal: 'animales',
  comida: 'comida', comidas: 'comida',
  paises: 'paises', pais: 'paises',
  futbol: 'futbol', futbolistas: 'futbol',
  anime: 'anime', animes: 'anime',
  objetos: 'objetos', objeto: 'objetos', cosas: 'objetos',
  profesiones: 'profesiones', profesion: 'profesiones', trabajos: 'profesiones',
  peliculas: 'peliculas', pelicula: 'peliculas', pelis: 'peliculas', peli: 'peliculas', cine: 'peliculas',
  cantantes: 'cantantes', cantante: 'cantantes', musica: 'cantantes', artistas: 'cantantes'
}

function oculta(j) {
  return j.palabra.split(' ').map(p => p.split('').map(c => {
    const n = normalizar(c)
    return /[a-zñ]/.test(n) && !j.letras.has(n) ? '_' : c.toUpperCase()
  }).join(' ')).join('   ')
}

const palabrasDe = c => c?.palabras || [...Object.values(c?.generos || {}).flat(), ...c?.otras || []]

const completa = j => !oculta(j).includes('_')

const linea = (x1, y1, x2, y2, color = tiza) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`
const texto = (x, y, t, tam, color, extra = '') => `<text x="${x}" y="${y}" font-family="${fuente}" font-weight="bold" font-size="${tam}" fill="${color}" ${extra}>${esc(t)}</text>`

function svgMuneco(errores) {
  const perdio = errores >= maxErrores
  const c = perdio ? rojo : tiza
  const partes = [
    `<circle cx="300" cy="175" r="34" fill="none" stroke="${c}" stroke-width="9"/>`,
    linea(300, 209, 300, 320, c),
    linea(300, 235, 252, 285, c),
    linea(300, 235, 348, 285, c),
    linea(300, 320, 258, 385, c),
    linea(300, 320, 342, 385, c)
  ]
  const ojos = perdio ? texto(300, 186, 'x  x', 26, rojo, 'text-anchor="middle"') : ''
  return [linea(70, 440, 250, 440), linea(130, 440, 130, 70), linea(130, 70, 300, 70), linea(130, 125, 185, 70), linea(300, 70, 300, 141), ...partes.slice(0, errores), ojos].join('')
}

function svgPalabra(j) {
  const perdio = j.errores >= maxErrores
  const filas = []
  let fila = []
  for (const p of j.palabra.toUpperCase().split(' ')) {
    if (fila.length && [...fila, p].join(' ').length > 13) {
      filas.push(fila)
      fila = []
    }
    fila.push(p)
  }
  filas.push(fila)
  const paso = Math.min(46, 530 / Math.max(...filas.map(f => f.join(' ').length)))
  const yBase = 300 - (filas.length - 1) * 38
  return filas.map((f, i) => {
    const y = yBase + i * paso * 1.55
    return [...f.join(' ')].map((c, k) => {
      if (c === ' ') return ''
      const x = 410 + k * paso + paso / 2
      const visible = j.letras.has(normalizar(c))
      const letra = visible || perdio ? texto(x, y, c, paso * 0.78, visible ? tiza : rojo, 'text-anchor="middle"') : ''
      return `${letra}<line x1="${x - paso * 0.36}" y1="${y + 10}" x2="${x + paso * 0.36}" y2="${y + 10}" stroke="${tiza}" stroke-width="4" stroke-linecap="round"/>`
    }).join('')
  }).join('')
}

function svgUsadas(j) {
  const objetivo = soloLetras(j.palabra)
  return [...j.letras].sort().map((l, i) => {
    const x = 410 + (i % 14) * 40
    const y = 470 + Math.floor(i / 14) * 44
    const bien = objetivo.includes(l)
    return texto(x, y, l.toUpperCase(), 30, bien ? verde : rojo) + (bien ? '' : `<line x1="${x - 3}" y1="${y - 10}" x2="${x + 24}" y2="${y - 10}" stroke="${rojo}" stroke-width="3"/>`)
  }).join('')
}

async function imagen(j) {
  const gano = completa(j)
  const perdio = j.errores >= maxErrores
  const quedan = maxErrores - j.errores
  const vidas = Array.from({ length: maxErrores }, (_, i) => `<circle cx="${800 + i * 30}" cy="95" r="10" fill="${i < quedan ? verde : 'none'}" stroke="${i < quedan ? verde : rojo}" stroke-width="3"/>`).join('')
  const estado = gano ? texto(410, 185, '¡GANASTE!', 40, verde) : perdio ? texto(410, 185, '¡AHORCADO!', 40, rojo) : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">` +
    `<rect width="${ancho}" height="${alto}" fill="${fondo}"/>` +
    `<rect x="16" y="16" width="${ancho - 32}" height="${alto - 32}" rx="18" fill="none" stroke="#d5d8dc" stroke-width="14"/>` +
    texto(410, 105, 'AHORCADO', 44, tiza) + vidas +
    `<text x="410" y="140" font-family="${fuente}" font-size="26" fill="${morado}">${esc(j.categoria.nombre)}${j.grupo ? ` · ${esc(j.grupo)}` : ''}</text>` +
    `<text x="950" y="568" font-family="${fuente}" font-size="26" text-anchor="end" fill="${tiza}"><tspan font-weight="bold" fill="${perdio ? rojo : morado}">${j.errores}/${maxErrores}</tspan> fallos</text>` +
    estado + svgMuneco(j.errores) + svgPalabra(j) +
    `<text x="410" y="430" font-family="${fuente}" font-size="22" fill="${gris}">${j.letras.size ? 'Letras usadas:' : 'Escribe una letra para empezar'}</text>` +
    svgUsadas(j) + '</svg>'
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer()
}

const resumen = j => `\`\`\`${oculta(j)}\`\`\`\n- _Fallos: *${j.errores}* de *${maxErrores}*_ 💀`

async function mandar(conn, j, texto, quoted, mentions = []) {
  let enviado
  try {
    enviado = await conn.sendMessage(j.chat, { image: await imagen(j), caption: texto, mentions }, { quoted })
  } catch (e) {
    console.error('❌ ahorcado: no se pudo dibujar,', e.message)
    enviado = await conn.sendMessage(j.chat, { text: `${resumen(j)}${texto ? `\n\n${texto}` : ''}`, mentions }, { quoted })
  }
  if (enviado?.key?.id) {
    j.mensajes.add(enviado.key.id)
    if (j.anterior) conn.sendMessage(j.chat, { delete: j.anterior }).catch(() => {})
    j.anterior = enviado.key
  }
  return enviado
}

const esJugador = (m, j) => m.sender === j.jugador || (j.jugadorPn && m.pn?.(m.sender) === j.jugadorPn)
const buscar = m => (activos.get(m.chat) || []).find(j => esJugador(m, j))
const sigue = j => (activos.get(j.chat) || []).includes(j)

function terminar(j) {
  clearTimeout(j.timer)
  const resto = (activos.get(j.chat) || []).filter(x => x !== j)
  if (resto.length) activos.set(j.chat, resto)
  else activos.delete(j.chat)
}

function vigilar(conn, j) {
  clearTimeout(j.timer)
  j.timer = setTimeout(() => {
    if (!sigue(j)) return
    terminar(j)
    conn.sendMessage(j.chat, { text: `- _El ahorcado de *${tag(j.jugador)}* se cerró porque no siguió jugando._ ⏰\n- _Era *${j.palabra.toUpperCase()}*._ 🪢`, mentions: [j.jugador] }).catch(() => {})
  }, inactividad)
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const actual = buscar(m)
  const orden = normalizar(text)
  const categorias = leerDatos('game/hangman', {})

  if (actual) return m.reply(`_Ya tienes un ahorcado en juego, termínalo para abrir otro. Si lo dejas *${inactividad / 60000}* minuto sin jugar, se cierra solo._ 🪢`)

  const disponibles = Object.keys(categorias).filter(k => palabrasDe(categorias[k]).length)
  if (!disponibles.length) return m.reply('_No hay palabras guardadas._')
  const clave = orden ? alias[orden] : disponibles[Math.floor(Math.random() * disponibles.length)]
  if (!clave || !disponibles.includes(clave)) {
    const lista = disponibles.map(k => `- _*${usedPrefix + command} ${k}* ${categorias[k].emoji}_`).join('\n')
    return m.reply(`_*Categorías del ahorcado*_ 🪢\n\n${lista}\n\n_O escribe solo *${usedPrefix + command}* para una al azar._`)
  }

  const categoria = categorias[clave]
  const palabra = elegirSinRepetir(`ahorcado:${clave}:${m.chat}`, palabrasDe(categoria))
  const grupo = Object.entries(categoria.generos || {}).find(([, lista]) => lista.includes(palabra))?.[0] || null
  const juego = { chat: m.chat, jugador: m.sender, jugadorPn: m.pn?.(m.sender), palabra, categoria, grupo, letras: new Set(), errores: 0, mensajes: new Set(), avisados: new Set() }
  activos.set(m.chat, [...(activos.get(m.chat) || []), juego])
  vigilar(conn, juego)
  return mandar(conn, juego, `- _Escribe *una letra* para probarla, o la *palabra completa* si ya la sabes._ ✍️\n- _Pierdes si fallas *${maxErrores}* veces._ 💀\n- _Premio: *${economia.ahorcado.monedas}* monedas si la completas._ 🪙`, m)
}

async function avisarAjeno(m, conn) {
  const juegos = activos.get(m.chat) || []
  if (!juegos.length) return false
  const texto = normalizar(m.text)
  const citado = m.quoted?.id && juegos.find(j => j.mensajes.has(m.quoted.id))
  if (citado ? !/^[a-zñ ]{1,30}$/.test(texto) || /^(ja|je|xd)/.test(texto) : !/^[a-zñ]$/.test(texto)) return false
  const juego = citado || juegos[juegos.length - 1]
  if (juego.avisados.has(m.sender)) return true
  juego.avisados.add(m.sender)
  await conn.sendMessage(m.chat, { text: `_Este ahorcado es de *${tag(juego.jugador)}*, empieza el tuyo para jugar._ 🪢`, mentions: [juego.jugador] }, { quoted: m })
  return true
}

handler.before = async (m, { conn, user }) => {
  if (m.fromMe || !m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false
  const juego = buscar(m)
  if (!juego) return avisarAjeno(m, conn)

  const intento = normalizar(m.text)
  const objetivo = soloLetras(juego.palabra)
  const esLetra = /^[a-zñ]$/.test(intento)
  const esPalabra = !esLetra && /^[a-zñ ]+$/.test(intento) && soloLetras(intento).length === objetivo.length && intento.split(/\s+/).length === juego.palabra.split(' ').length
  if (!esLetra && !esPalabra) return false

  vigilar(conn, juego)

  if (esLetra) {
    if (juego.letras.has(intento)) {
      await conn.sendMessage(m.chat, { react: { text: '🔁', key: m.key } }).catch(() => {})
      return true
    }
    juego.letras.add(intento)
    if (!objetivo.includes(intento)) juego.errores++
  } else if (soloLetras(intento) === objetivo) {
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
    return mandar(conn, juego, `- _*¡${tag(m.sender)}* ganó! Era *${juego.palabra.toUpperCase()}*._ 🎉\n${premio}`, m, [m.sender])
  }

  if (juego.errores >= maxErrores) {
    terminar(juego)
    return mandar(conn, juego, `- _*¡${tag(m.sender)}* quedó ahorcado!_ 💀\n- _Era *${juego.palabra.toUpperCase()}*._ 🪢`, m, [m.sender])
  }

  return mandar(conn, juego, '', m)
}

handler.command = ['ahorcado', 'hangman']
handler.exp = 0

export default handler
