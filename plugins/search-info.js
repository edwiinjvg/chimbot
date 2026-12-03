import { getJson } from '../lib/helpers/http.js'

const identidad = { 'User-Agent': 'ChimBot/1.0 (bot de WhatsApp)' }

const cortar = (texto, max) => texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, '') + '...' : texto

const climas = {
  0: ['despejado', '☀️'], 1: ['casi despejado', '🌤️'], 2: ['parcialmente nublado', '⛅'], 3: ['nublado', '☁️'],
  45: ['con niebla', '🌫️'], 48: ['con niebla', '🌫️'],
  51: ['con llovizna ligera', '🌦️'], 53: ['con llovizna', '🌦️'], 55: ['con llovizna fuerte', '🌧️'],
  56: ['con llovizna helada', '🌧️'], 57: ['con llovizna helada', '🌧️'],
  61: ['con lluvia ligera', '🌦️'], 63: ['lloviendo', '🌧️'], 65: ['con lluvia fuerte', '🌧️'],
  66: ['con lluvia helada', '🌧️'], 67: ['con lluvia helada', '🌧️'],
  71: ['con nieve ligera', '🌨️'], 73: ['nevando', '🌨️'], 75: ['con nieve fuerte', '❄️'], 77: ['con granizo fino', '🌨️'],
  80: ['con chubascos', '🌦️'], 81: ['con chubascos', '🌧️'], 82: ['con chubascos fuertes', '⛈️'],
  85: ['con nevadas', '🌨️'], 86: ['con nevadas fuertes', '❄️'],
  95: ['con tormenta', '⛈️'], 96: ['con tormenta y granizo', '⛈️'], 99: ['con tormenta y granizo', '⛈️']
}

async function letra(m, texto) {
  const lista = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(texto)}`, { headers: identidad, timeout: 20_000 })
  const conLetra = lista.filter(c => c.plainLyrics?.trim())
  const cancion = conLetra.find(c => c.artistName.trim().toLowerCase() !== c.trackName.trim().toLowerCase()) || conLetra[0]
  if (!cancion) {
    await m.reply('_No encontré la letra de esa canción._ 🎵')
    return false
  }
  return m.reply(`- _*${cancion.trackName}* de *${cancion.artistName}*_ 🎵\n\n${cortar(cancion.plainLyrics.trim(), 3500)}`)
}

async function wiki(m, conn, texto) {
  const busqueda = await getJson(`https://es.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=${encodeURIComponent(texto)}`, { headers: identidad })
  const titulo = busqueda.query?.search?.[0]?.title
  if (!titulo) {
    await m.reply('_No encontré nada sobre eso en Wikipedia._ 📚')
    return false
  }
  const r = await getJson(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`, { headers: identidad })
  const resumen = `- _*${r.title}*_ 📚\n\n_${cortar(r.extract || 'Sin resumen.', 1500)}_\n\n${r.content_urls?.desktop?.page || ''}`.trim()
  if (r.thumbnail?.source) {
    try {
      return await conn.sendMessage(m.chat, { image: { url: r.thumbnail.source }, caption: resumen }, { quoted: m })
    } catch {}
  }
  return m.reply(resumen)
}

async function clima(m, texto) {
  const lugar = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=${encodeURIComponent(texto)}`, { headers: identidad })).results?.[0]
  if (!lugar) {
    await m.reply('_No encontré esa ciudad._ 🗺️')
    return false
  }
  const datos = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lugar.latitude}&longitude=${lugar.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`, { headers: identidad })
  const ahora = datos.current
  const hoy = datos.daily
  const [estado, emoji] = climas[ahora.weather_code] || ['con clima variable', '🌡️']
  const r = n => Math.round(n)
  const sitio = [lugar.name, lugar.admin1 !== lugar.name ? lugar.admin1 : null, lugar.country].filter(Boolean).join(', ')
  return m.reply([
    `- _Clima en *${sitio}*_ ${emoji}`,
    `- _Ahora hay *${r(ahora.temperature_2m)}°C* y está ${estado}, se siente como *${r(ahora.apparent_temperature)}°C*._ 🌡️`,
    `- _Hoy: mínima *${r(hoy.temperature_2m_min[0])}°C*, máxima *${r(hoy.temperature_2m_max[0])}°C*._ 📈`,
    `- _Probabilidad de lluvia: *${hoy.precipitation_probability_max[0] ?? 0}%*._ 🌧️`,
    `- _Humedad: *${ahora.relative_humidity_2m}%*, viento: *${r(ahora.wind_speed_10m)} km/h*._ 💨`
  ].join('\n\n'))
}

const sinTexto = {
  letra: (p, c) => `_Escribe qué buscar, por ejemplo: *${p + c} despacito*_`,
  wiki: () => '_Escribe el tema que quieres buscar en Wikipedia._ 📚',
  clima: () => '_Escribe la ciudad de la que quieres ver el clima._ 🌦️'
}
const tipoDe = command => ({ lyrics: 'letra', wikipedia: 'wiki', tiempo: 'clima' })[command] || command

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const tipo = tipoDe(command)
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(sinTexto[tipo](usedPrefix, command))
    return false
  }

  await m.espera('🔍')
  try {
    if (tipo === 'letra') return await letra(m, texto)
    if (tipo === 'wiki') return await wiki(m, conn, texto)
    return await clima(m, texto)
  } catch (e) {
    console.error(`❌ ${tipo}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['letra', 'lyrics', 'wiki', 'wikipedia', 'clima', 'tiempo']

export default handler
