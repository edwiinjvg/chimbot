import { getJson } from '../../lib/helpers/http.js'

const identidad = { 'User-Agent': 'ChimBot/1.0 (bot de WhatsApp)' }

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

let handler = async (m, { text, usedPrefix, command }) => {
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(`_Mira el clima de una ciudad con *${usedPrefix + command} <ciudad>*._ 🌦️`)
    return false
  }

  await m.espera('🔍')
  try {
    const lugar = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=${encodeURIComponent(texto)}`, { headers: identidad })).results?.[0]
    if (!lugar) {
      await m.reply(`_No encontré resultados para *${texto}* en el clima, inténtalo de nuevo._ 🔄`)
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
  } catch (e) {
    console.error('❌ clima:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['weather', 'clima', 'tiempo']

export default handler
