import sharp from 'sharp'
import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const maxIntentos = 6
const largos = [4, 5, 6, 7]
const inactividad = 2 * 60 * 1000
const activos = new Map()

const ancho = 1000
const alto = 1000
const fuente = 'Arial, Helvetica, sans-serif'
const colores = { verde: '#2f9e44', amarillo: '#e8b923', gris: '#787c7e' }
const cuadros = { verde: '🟩', amarillo: '🟨', gris: '⬛' }
const teclado = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM']

const normalizar = t => String(t).toLowerCase().trim().replace(/ñ/g, '\u0000')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ')

let cache
function datos() {
  if (!cache) {
    const d = leerDatos('game/wordle', {})
    cache = { respuestas: d.respuestas || {}, validas: new Set(largos.flatMap(n => [...d.validas?.[n] || [], ...(d.respuestas?.[n] || []).map(normalizar)])) }
  }
  return cache
}

function evaluar(intento, objetivo) {
  const r = Array(objetivo.length).fill('gris')
  const resto = [...objetivo]
  ;[...intento].forEach((l, i) => {
    if (l === objetivo[i]) {
      r[i] = 'verde'
      resto[i] = null
    }
  })
  ;[...intento].forEach((l, i) => {
    if (r[i] === 'verde') return
    const k = resto.indexOf(l)
    if (k >= 0) {
      r[i] = 'amarillo'
      resto[k] = null
    }
  })
  return r
}

function estadoTeclas(j) {
  const estados = {}
  j.intentos.forEach(({ palabra, colores: c }) => [...palabra].forEach((l, i) => {
    const antes = estados[l]
    if (c[i] === 'verde' || (c[i] === 'amarillo' && antes !== 'verde') || !antes) estados[l] = c[i]
  }))
  return estados
}

const gano = j => j.intentos.at(-1)?.palabra === j.objetivo

async function imagen(j) {
  const lado = 92
  const sep = 10
  const largo = j.objetivo.length
  const x0 = (ancho - (largo * lado + (largo - 1) * sep)) / 2
  const y0 = 135
  const perdio = !gano(j) && j.intentos.length >= maxIntentos
  const subtitulo = gano(j) ? '¡GANASTE!' : perdio ? `ERA ${j.objetivo.toUpperCase()}` : `Intento ${j.intentos.length + 1} de ${maxIntentos}`
  const colorSub = gano(j) ? colores.verde : perdio ? '#e03131' : '#6b6b6b'
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="#ffffff"/>`
  svg += `<rect x="16" y="16" width="${ancho - 32}" height="${alto - 32}" rx="18" fill="none" stroke="#d5d8dc" stroke-width="14"/>`
  svg += `<text x="500" y="82" font-family="${fuente}" font-size="46" font-weight="bold" text-anchor="middle" fill="#222222">WORDLE</text>`
  svg += `<text x="500" y="118" font-family="${fuente}" font-size="24" font-weight="bold" text-anchor="middle" fill="${colorSub}">${subtitulo}</text>`
  for (let f = 0; f < maxIntentos; f++) {
    const fila = j.intentos[f]
    for (let i = 0; i < largo; i++) {
      const x = x0 + i * (lado + sep)
      const y = y0 + f * (lado + sep)
      const color = fila ? colores[fila.colores[i]] : null
      svg += `<rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="6" fill="${color || '#ffffff'}" stroke="${color || '#d3d6da'}" stroke-width="4"/>`
      if (fila) svg += `<text x="${x + lado / 2}" y="${y + lado / 2 + 18}" font-family="${fuente}" font-size="52" font-weight="bold" text-anchor="middle" fill="#ffffff">${fila.palabra[i].toUpperCase()}</text>`
    }
  }
  const estados = estadoTeclas(j)
  teclado.forEach((fila, f) => {
    const tw = 70
    const ts = 8
    const xs = (ancho - (fila.length * tw + (fila.length - 1) * ts)) / 2
    ;[...fila].forEach((l, i) => {
      const x = xs + i * (tw + ts)
      const y = 752 + f * 72
      const e = estados[l.toLowerCase()]
      svg += `<rect x="${x}" y="${y}" width="${tw}" height="64" rx="8" fill="${e ? colores[e] : '#d3d6da'}"/>`
      svg += `<text x="${x + tw / 2}" y="${y + 44}" font-family="${fuente}" font-size="32" font-weight="bold" text-anchor="middle" fill="${e ? '#ffffff' : '#222222'}">${l}</text>`
    })
  })
  svg += '</svg>'
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer()
}

const resumen = j => j.intentos.map(f => `${f.colores.map(c => cuadros[c]).join('')} ${f.palabra.toUpperCase()}`).join('\n') || '⬜'.repeat(j.objetivo.length)

async function mandar(conn, j, texto, quoted, mentions = []) {
  let enviado
  try {
    enviado = await conn.sendMessage(j.chat, { image: await imagen(j), caption: texto, mentions }, { quoted })
  } catch (e) {
    console.error('❌ wordle: no se pudo dibujar,', e.message)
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
    conn.sendMessage(j.chat, { text: `- _El wordle de *${tag(j.jugador)}* se cerró porque no siguió jugando._ ⏰\n- _Era *${j.palabra.toUpperCase()}*._ 🟩`, mentions: [j.jugador] }).catch(() => {})
  }, inactividad)
}

let handler = async (m, { conn }) => {
  const actual = buscar(m)
  if (actual) return m.reply(`_Ya tienes un wordle en juego, termínalo para abrir otro. Si lo dejas *${inactividad / 60000}* minutos sin jugar, se cierra solo._ 🟩`)

  const { respuestas } = datos()
  const opciones = largos.filter(n => respuestas[n]?.length)
  if (!opciones.length) return m.reply('_No hay palabras guardadas._')
  const largo = opciones[Math.floor(Math.random() * opciones.length)]
  const palabra = elegirSinRepetir(`wordle:${largo}:${m.chat}`, respuestas[largo])
  const juego = { chat: m.chat, jugador: m.sender, jugadorPn: m.pn?.(m.sender), palabra, objetivo: normalizar(palabra), intentos: [], mensajes: new Set(), avisados: new Set() }
  activos.set(m.chat, [...(activos.get(m.chat) || []), juego])
  vigilar(conn, juego)
  const premios = economia.wordle.monedas
  return mandar(conn, juego, [
    `- _Escribe una palabra de *${largo}* letras. Tienes *${maxIntentos}* intentos._ ✍️`,
    '- _🟩 La letra está en su lugar._',
    '- _🟨 La letra está, pero en otro lugar._',
    '- _⬛ La letra no está._',
    `- _Premio: de *${premios[0]}* a *${premios[premios.length - 1]}* monedas, según los intentos._ 🪙`
  ].join('\n'), m)
}

async function avisarAjeno(m, conn) {
  const juegos = activos.get(m.chat) || []
  if (!juegos.length || !m.quoted?.id) return false
  const juego = juegos.find(j => j.mensajes.has(m.quoted.id))
  if (!juego || !/^[a-zñ]{4,7}$/.test(normalizar(m.text))) return false
  if (juego.avisados.has(m.sender)) return true
  juego.avisados.add(m.sender)
  await conn.sendMessage(m.chat, { text: `_Este wordle es de *${tag(juego.jugador)}*, empieza el tuyo para jugar._ 🟩`, mentions: [juego.jugador] }, { quoted: m })
  return true
}

handler.before = async (m, { conn, user }) => {
  if (m.fromMe || !m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false
  const juego = buscar(m)
  if (!juego) return avisarAjeno(m, conn)

  const intento = normalizar(m.text)
  if (!/^[a-zñ]{4,7}$/.test(intento)) return false
  const largo = juego.objetivo.length
  if (intento.length !== largo) {
    if (!datos().validas.has(intento)) return false
    vigilar(conn, juego)
    await m.reply(`_Esta vez la palabra es de *${largo}* letras, no de ${intento.length}._ 🔢`)
    return true
  }
  vigilar(conn, juego)

  if (juego.intentos.some(f => f.palabra === intento)) {
    await conn.sendMessage(m.chat, { react: { text: '🔁', key: m.key } }).catch(() => {})
    return true
  }
  if (!datos().validas.has(intento)) {
    await m.reply(`_*${intento.toUpperCase()}* no está en mi lista de palabras, prueba otra._ 📖`)
    return true
  }

  juego.intentos.push({ palabra: intento, colores: evaluar(intento, juego.objetivo) })

  if (gano(juego)) {
    terminar(juego)
    const n = juego.intentos.length
    const monedas = economia.wordle.monedas[n - 1]
    let premio
    if (user.registered) {
      user.coins += monedas
      premio = `- _Gana *${monedas}* monedas._ 🪙`
    } else {
      premio = '- _No está registrado, no recibe premio._'
    }
    return mandar(conn, juego, `- _*¡${tag(m.sender)}* lo adivinó en *${n}* ${n === 1 ? 'intento' : 'intentos'}! Era *${juego.palabra.toUpperCase()}*._ 🎉\n${premio}`, m, [m.sender])
  }

  if (juego.intentos.length >= maxIntentos) {
    terminar(juego)
    return mandar(conn, juego, `- _*¡${tag(m.sender)}* se quedó sin intentos!_ 💀\n- _Era *${juego.palabra.toUpperCase()}*._ 🟩`, m, [m.sender])
  }

  return mandar(conn, juego, '', m)
}

handler.command = ['wordle']
handler.exp = 0

export default handler
