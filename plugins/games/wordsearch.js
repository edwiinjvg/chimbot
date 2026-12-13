import sharp from 'sharp'
import { tag, leerDatos, nombreDe } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const activos = new Map()
const minuto = 60 * 1000
const columnas = 'ABCDEFGHIJKL'
const relleno = 'AAAAEEEEIIIOOOUUSSRRNNLLDDTTCCMMPBGVFHJQZYXÑ'
const fuente = 'Arial, Helvetica, sans-serif'
const colores = ['#2f9e44', '#1c7ed6', '#e8590c', '#ae3ec9', '#e8b923', '#0ca678', '#d6336c', '#5c7cfa']
const rojo = '#e03131'

const nivel = { lado: 10, palabras: 7, dirs: [[1, 0], [0, 1], [1, 1], [1, -1]], tiempo: 4 * minuto }
const aliasTema = {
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

const normalizar = t => String(t).toLowerCase().trim().replace(/ñ/g, '\u0000')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ')
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const azar = n => Math.floor(Math.random() * n)
const gruposDe = c => c?.generos || { todo: c?.palabras || [] }
const coord = (x, y) => `${columnas[x]}${y + 1}`

function mezclar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = azar(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function armar(candidatas) {
  const { lado, dirs } = nivel
  let mejor = null
  for (let intento = 0; intento < 30; intento++) {
    const grid = Array.from({ length: lado }, () => Array(lado).fill(null))
    const puestas = []
    for (const palabra of mezclar(candidatas)) {
      if (puestas.length >= nivel.palabras) break
      if (puestas.some(p => p.palabra === palabra)) continue
      for (let t = 0; t < 150; t++) {
        const [dx, dy] = dirs[azar(dirs.length)]
        const x = azar(lado)
        const y = azar(lado)
        const fx = x + dx * (palabra.length - 1)
        const fy = y + dy * (palabra.length - 1)
        if (fx < 0 || fx >= lado || fy < 0 || fy >= lado) continue
        if ([...palabra].some((l, i) => {
          const c = grid[y + dy * i][x + dx * i]
          return c && c !== l
        })) continue
        ;[...palabra].forEach((l, i) => { grid[y + dy * i][x + dx * i] = l })
        puestas.push({ palabra, x, y, fx, fy })
        break
      }
    }
    if (!mejor || puestas.length > mejor.puestas.length) mejor = { grid, puestas }
    if (puestas.length >= nivel.palabras) break
  }
  for (const fila of mejor.grid) fila.forEach((c, i) => { fila[i] = c || relleno[azar(relleno.length)] })
  return mejor
}

async function imagen(j, final = false) {
  const n = nivel.lado
  const celda = Math.floor(660 / n)
  const gx = 90
  const gy = 150
  const ancho = 1200
  const alto = gy + n * celda + 60
  const cx = x => gx + x * celda + celda / 2
  const cy = y => gy + y * celda + celda / 2
  const halladas = j.palabras.filter(p => p.quien).length
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="#ffffff"/>`
  svg += `<rect x="16" y="16" width="${ancho - 32}" height="${alto - 32}" rx="18" fill="none" stroke="#d5d8dc" stroke-width="14"/>`
  svg += `<text x="${gx + n * celda / 2}" y="78" font-family="${fuente}" font-size="46" font-weight="bold" text-anchor="middle" fill="#222222">SOPA DE LETRAS</text>`
  svg += `<rect x="${gx}" y="${gy}" width="${n * celda}" height="${n * celda}" rx="10" fill="#f8f9fa" stroke="#d3d6da" stroke-width="3"/>`
  j.palabras.forEach((p, i) => {
    if (!p.quien && !final) return
    const color = p.quien ? colores[i] : rojo
    svg += `<line x1="${cx(p.x)}" y1="${cy(p.y)}" x2="${cx(p.fx)}" y2="${cy(p.fy)}" stroke="${color}" stroke-opacity="${p.quien ? 0.45 : 0.3}" stroke-width="${celda * 0.78}" stroke-linecap="round"/>`
  })
  for (let i = 0; i < n; i++) {
    svg += `<text x="${cx(i)}" y="${gy - 14}" font-family="${fuente}" font-size="24" font-weight="bold" text-anchor="middle" fill="#868e96">${columnas[i]}</text>`
    svg += `<text x="${gx - 24}" y="${cy(i) + 9}" font-family="${fuente}" font-size="24" font-weight="bold" text-anchor="middle" fill="#868e96">${i + 1}</text>`
  }
  const tam = Math.round(celda * 0.55)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    svg += `<text x="${cx(x)}" y="${cy(y) + tam * 0.36}" font-family="${fuente}" font-size="${tam}" font-weight="bold" text-anchor="middle" fill="#222222">${j.grid[y][x]}</text>`
  }
  const lx = gx + n * celda + 60
  svg += `<text x="${lx}" y="${gy + n * celda - 6}" font-family="${fuente}" font-size="26" fill="#6b6b6b"><tspan font-weight="bold" fill="#222222">${halladas}/${j.palabras.length}</tspan> encontradas</text>`
  svg += `<text x="${lx}" y="${j.genero ? 72 : 90}" font-family="${fuente}" font-size="26" fill="#6b6b6b">Categoría: <tspan font-weight="bold" fill="#222222">${esc(j.tema)}</tspan></text>`
  if (j.genero) svg += `<text x="${lx}" y="108" font-family="${fuente}" font-size="26" fill="#6b6b6b">${esc(j.grupo)}: <tspan font-weight="bold" fill="#222222">${esc(j.genero)}</tspan></text>`
  svg += `<text x="${lx}" y="${gy + 20}" font-family="${fuente}" font-size="28" font-weight="bold" fill="#222222">PALABRAS</text>`
  j.palabras.forEach((p, i) => {
    const y = gy + 80 + i * 74
    const texto = p.mostrar
    const color = p.quien ? colores[i] : final ? rojo : null
    svg += `<circle cx="${lx + 12}" cy="${y - 11}" r="10" fill="${color || 'none'}" stroke="${color || '#adb5bd'}" stroke-width="3"/>`
    svg += `<text x="${lx + 36}" y="${y}" font-family="${fuente}" font-size="32" font-weight="bold" fill="${p.quien ? '#adb5bd' : final ? rojo : '#222222'}"${p.quien ? ' text-decoration="line-through"' : ''}>${texto}</text>`
    if (p.quien) {
      svg += `<text x="${lx + 36}" y="${y + 26}" font-family="${fuente}" font-size="20" fill="${colores[i]}">${esc(p.nombre)}</text>`
    }
  })
  svg += '</svg>'
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer()
}

const textoLista = j => j.palabras.map(p => p.quien ? `- ~${p.mostrar}~ ✅` : `- ${p.mostrar}`).join('\n')
const textoGrid = j => '```' + j.grid.map(f => f.join(' ')).join('\n') + '```'

async function mandar(conn, j, texto, quoted, mentions = [], final = false) {
  let enviado
  try {
    enviado = await conn.sendMessage(j.chat, { image: await imagen(j, final), caption: texto, mentions }, { quoted })
  } catch (e) {
    console.error('❌ sopa: no se pudo dibujar,', e.message)
    enviado = await conn.sendMessage(j.chat, { text: `${textoGrid(j)}\n\n${textoLista(j)}${texto ? `\n\n${texto}` : ''}`, mentions }, { quoted })
  }
  if (enviado?.key) {
    if (j.anterior) conn.sendMessage(j.chat, { delete: j.anterior }).catch(() => {})
    j.anterior = enviado.key
  }
  return enviado
}

function terminar(j) {
  clearTimeout(j.timer)
  if (activos.get(j.chat) === j) activos.delete(j.chat)
}

function resumen(j) {
  const cuenta = {}
  for (const p of j.palabras) if (p.quien) cuenta[p.quien] = (cuenta[p.quien] || 0) + 1
  const orden = Object.entries(cuenta).sort((a, b) => b[1] - a[1])
  if (!orden.length) return { lineas: ['- _Nadie encontró ninguna palabra._ 😴'], mentions: [] }
  const lineas = orden.map(([jid, c]) => `- _*${tag(jid)}*: *${c}* ${c === 1 ? 'palabra' : 'palabras'}_`)
  const max = orden[0][1]
  const mejores = orden.filter(([, c]) => c === max).map(([jid]) => jid)
  const ganan = mejores.filter(jid => global.db?.data?.users?.[jid]?.registered)
  ganan.forEach(jid => { global.db.data.users[jid].coins += economia.sopa.extra })
  if (ganan.length) lineas.push('', `- _${ganan.map(jid => `*${tag(jid)}*`).join(', ')} ${ganan.length > 1 ? 'se llevan' : 'se lleva'} *${economia.sopa.extra}* monedas extra por encontrar más._ 🏆`)
  return { lineas, mentions: orden.map(([jid]) => jid) }
}

function cerrar(conn, j, motivo, quoted) {
  terminar(j)
  const { lineas, mentions } = resumen(j)
  return mandar(conn, j, [motivo, '', ...lineas].join('\n'), quoted, mentions, true)
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const actual = activos.get(m.chat)
  if (actual) {
    const segundos = Math.max(1, Math.ceil((actual.fin - Date.now()) / 1000))
    const queda = segundos < 60 ? `${segundos} segundos` : `${Math.ceil(segundos / 60)} ${Math.ceil(segundos / 60) === 1 ? 'minuto' : 'minutos'}`
    return m.reply(`_Ya hay una sopa de letras en juego, termínenla para abrir otra. Si no, se cierra sola en *${queda}*._ 🔠`)
  }
  const opciones = args.map(normalizar)

  const categorias = leerDatos('game/hangman', {})
  const disponibles = Object.keys(categorias).filter(k => Object.values(gruposDe(categorias[k])).flat().length)
  if (!disponibles.length) return m.reply('_No hay palabras guardadas._')

  let clave = disponibles[azar(disponibles.length)]
  if (opciones.length) {
    clave = aliasTema[opciones.join(' ')]
    if (!clave || !disponibles.includes(clave)) {
      const lista = disponibles.map(k => `- _*${usedPrefix + command} ${k}* ${categorias[k].emoji || ''}_`).join('\n')
      return m.reply(`_*Temas de la sopa de letras*_ 🔠\n\n${lista}\n\n_O escribe solo *${usedPrefix + command}* para uno al azar._`)
    }
  }
  const categoria = categorias[clave]
  const sirven = lista => [...new Map(lista.map(w => normalizar(w).replace(/\s+/g, ' ')).filter(w => /^[a-zñ ]+$/.test(w)).map(w => [w.replace(/ /g, ''), w.toUpperCase()]).filter(([p]) => p.length >= 3 && p.length <= nivel.lado)).entries()]
  const grupos = Object.entries(gruposDe(categoria)).map(([genero, lista]) => [genero, sirven(lista)]).filter(([, lista]) => lista.length >= nivel.palabras)
  if (!grupos.length) return m.reply('_No pude armar la sopa de letras, intenta con otro tema._')
  const [genero, candidatas] = grupos[azar(grupos.length)]
  const mostrar = Object.fromEntries(candidatas.map(([p, w]) => [p.toUpperCase(), w]))
  const { grid, puestas } = armar(Object.keys(mostrar))
  if (puestas.length < 3) return m.reply('_No pude armar la sopa de letras, intenta con otro tema._')

  const juego = {
    chat: m.chat, tema: categoria.nombre || clave, genero: categoria.generos ? genero : null, grupo: categoria.grupo || 'Género', grid,
    palabras: puestas.map(p => ({ ...p, palabra: p.palabra.toLowerCase(), mostrar: mostrar[p.palabra], quien: null, nombre: null }))
  }
  juego.fin = Date.now() + nivel.tiempo
  activos.set(m.chat, juego)
  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    cerrar(conn, juego, '- _¡Se acabó el tiempo!_ ⏰\n- _En rojo están las que faltaron._').catch(e => console.error('❌ sopa:', e.message))
  }, nivel.tiempo)

  return mandar(conn, juego, [
    `_*Sopa de letras*_ ${categoria.emoji || '🔠'}`,
    '',
    `- _Categoría: *${juego.tema}*._`,
    ...juego.genero ? [`- _${juego.grupo}: *${juego.genero}*._`] : [],
    '- _Para marcar una palabra escriban dónde empieza y dónde termina, por ejemplo *C7 G7*._ ✍️',
    `- _Tienen *${nivel.tiempo / minuto}* minutos._ ⏳`,
    `- _Premio: *${economia.sopa.monedas}* monedas por palabra y *${economia.sopa.extra}* extra para quien encuentre más._ 🪙`
  ].join('\n'), m)
}

handler.before = async (m, { conn, user }) => {
  if (m.fromMe || !m.text) return false
  const juego = activos.get(m.chat)
  if (!juego) return false
  const r = normalizar(m.text).match(/^([a-l])\s*(\d{1,2})\s*(?:-|a|hasta|,|y)?\s*([a-l])\s*(\d{1,2})$/)
  if (!r) return false
  const n = nivel.lado
  const a = { x: columnas.indexOf(r[1].toUpperCase()), y: Number(r[2]) - 1 }
  const b = { x: columnas.indexOf(r[3].toUpperCase()), y: Number(r[4]) - 1 }
  if ([a.x, a.y, b.x, b.y].some(v => v < 0 || v >= n)) return false

  const coincide = p => (p.x === a.x && p.y === a.y && p.fx === b.x && p.fy === b.y) || (p.x === b.x && p.y === b.y && p.fx === a.x && p.fy === a.y)
  const palabra = juego.palabras.find(coincide)
  if (!palabra) {
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    return true
  }
  if (palabra.quien) {
    await conn.sendMessage(m.chat, { react: { text: '🔁', key: m.key } }).catch(() => {})
    return true
  }

  palabra.quien = m.sender
  palabra.nombre = '@' + String(nombreDe(conn, m, m.sender) || tag(m.sender)).replace(/^@/, '').slice(0, 18)
  let premio
  if (user.registered) {
    user.coins += economia.sopa.monedas
    premio = `- _Gana *${economia.sopa.monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }
  const aviso = `- _*¡${tag(m.sender)}* encontró *${palabra.mostrar}*!_ 🎉\n${premio}`

  if (juego.palabras.every(p => p.quien)) {
    await cerrar(conn, juego, `${aviso}\n\n- _*¡Encontraron todas las palabras!*_ 🔠`, m)
    return true
  }
  await mandar(conn, juego, aviso, m, [m.sender])
  return true
}

handler.command = ['6767']
handler.exp = 0

export default handler
