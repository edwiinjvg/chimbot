import { getJson, lolhuman, hayLolhuman, traducir } from '../lib/helpers/http.js'

const identidad = { 'User-Agent': 'ChimBot/1.0 (bot de WhatsApp)' }

const cortar = (texto, max) => texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, '') + '...' : texto
const cifra = n => Number.isFinite(Number(n)) ? new Intl.NumberFormat('es', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n)) : '?'
const lineas = filas => filas.filter(Boolean).join('\n')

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

const estadosAnime = { FINISHED: 'Finalizado', RELEASING: 'En emisión', NOT_YET_RELEASED: 'Próximamente', CANCELLED: 'Cancelado', HIATUS: 'En pausa' }
const generos = {
  Action: 'Acción', Adventure: 'Aventura', Comedy: 'Comedia', Drama: 'Drama', Ecchi: 'Ecchi', Fantasy: 'Fantasía', Horror: 'Terror',
  'Mahou Shoujo': 'Chicas mágicas', Mecha: 'Mecha', Music: 'Música', Mystery: 'Misterio', Psychological: 'Psicológico', Romance: 'Romance',
  'Sci-Fi': 'Ciencia ficción', 'Slice of Life': 'Recuentos de la vida', Sports: 'Deportes', Supernatural: 'Sobrenatural', Thriller: 'Suspenso'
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

async function google(m, texto) {
  const resultados = (await lolhuman('gsearch', { query: texto }, { timeout: 30_000 })).slice(0, 5)
  if (!resultados.length) {
    await m.reply('_No encontré resultados en Google._ 🔎')
    return false
  }
  const items = resultados.map(r => `- _*${r.title}*_\n${r.desc ? `_${cortar(r.desc.replace(/\s+/g, ' '), 160)}_\n` : ''}${r.link}`)
  return m.reply(`- _Resultados de *${texto}*_ 🔎\n\n${items.join('\n\n')}`)
}

async function preguntarIA(texto) {
  if (!global.ia?.key) throw new Error('sin key de IA')
  const pedir = async modelo => {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: texto }] }], generationConfig: { thinkingConfig: { thinkingLevel: 'minimal' } } }),
      signal: AbortSignal.timeout(20_000)
    })
    const json = await res.json()
    const salida = (json.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim()
    if (!salida) throw new Error('sin respuesta')
    return salida
  }
  try {
    return await Promise.any(['gemma-4-31b-it', 'gemma-4-26b-a4b-it'].map(pedir))
  } catch {
    return pedir('gemini-3.1-flash-lite')
  }
}

const camposCelular = ['Lanzamiento', 'Pantalla', 'Procesador', 'RAM', 'Almacenamiento', 'Cámara trasera', 'Cámara frontal', 'Batería', 'Carga', 'Sistema', 'Precio de lanzamiento']

async function celularLolhuman(m, conn, texto) {
  const d = await lolhuman('gsmarena', { query: texto }, { timeout: 60_000 })
  const filas = Object.values(d.specification || {}).flatMap(seccion => Object.entries(seccion || {}))
    .filter(([, v]) => v && typeof v !== 'object').slice(0, 22)
    .map(([k, v]) => `- _*${k.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())}:* ${cortar(String(v), 120)}_`)
  const ficha = `- _*${d.phone_name || texto}*_ 📱\n\n${filas.join('\n')}`
  if (d.phone_image) {
    try {
      return await conn.sendMessage(m.chat, { image: { url: d.phone_image }, caption: ficha }, { quoted: m })
    } catch {}
  }
  return m.reply(ficha)
}

async function celular(m, conn, texto) {
  let salida
  try {
    salida = await preguntarIA(`Dame la ficha técnica del celular "${texto}". Responde en español solo con estas líneas, sin introducción ni formato:\nNombre:\n${camposCelular.map(c => `${c}:`).join('\n')}\nSi ese celular no existe, responde solo: noexiste`)
  } catch (e) {
    console.error('❌ celular (IA):', e.message)
    if (hayLolhuman()) return celularLolhuman(m, conn, texto)
    throw e
  }
  if (/noexiste/i.test(salida)) {
    await m.reply('_No encontré ese celular, revisa el nombre del modelo._ 📱')
    return false
  }
  const filas = salida.split('\n').map(l => l.replace(/[*_]/g, '').trim()).filter(l => /^[^:]{2,30}:\s*\S/.test(l))
  const nombre = filas.find(l => /^nombre:/i.test(l))?.split(':').slice(1).join(':').trim() || texto
  const resto = filas.filter(l => !/^nombre:/i.test(l)).map(l => {
    const [k, ...v] = l.split(':')
    return `- _*${k.trim()}:* ${v.join(':').trim()}_`
  })
  return m.reply(`- _*${nombre}*_ 📱\n\n${resto.join('\n')}\n\n_Datos de la IA, pueden tener errores o no incluir los modelos más nuevos._ ⚠️`)
}

async function acordes(m, texto) {
  const r = await lolhuman('chord', { query: texto }, { timeout: 30_000 })
  if (!r?.chord) {
    await m.reply('_No encontré los acordes de esa canción._ 🎸')
    return false
  }
  return m.reply(`- _*${r.title}*_ 🎸${r.key ? `\n- _Tono: *${r.key}*_` : ''}\n\n\`\`\`${cortar(r.chord.trim(), 3200)}\`\`\``)
}

const anilist = (query, variables) => getJson('https://graphql.anilist.co', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({ query, variables }),
  timeout: 20_000
})
const sinHtml = t => (t || '').replace(/~!.*?!~/gs, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/__|\*\*/g, '').replace(/\n{3,}/g, '\n\n').trim()
const sinFicha = t => {
  const filas = t.split('\n')
  while (filas.length && (!filas[0].trim() || (filas[0].length < 80 && filas[0].includes(':')))) filas.shift()
  return filas.join('\n').trim()
}

async function animeInfo(m, conn, texto) {
  const a = (await anilist(`query ($s: String) { Media(search: $s, type: ANIME) { title { romaji english } episodes status averageScore genres seasonYear format coverImage { large } description(asHtml: false) siteUrl } }`, { s: texto })).data?.Media
  if (!a) {
    await m.reply('_No encontré ese anime._ 🍥')
    return false
  }
  const descripcion = cortar(await traducir(sinHtml(a.description)), 700)
  const texto2 = lineas([
    `- _*${a.title.english || a.title.romaji}*_ 🍥`,
    a.title.english && a.title.romaji !== a.title.english && `- _(${a.title.romaji})_`,
    a.episodes && `- _Episodios: *${a.episodes}*_`,
    a.status && `- _Estado: *${estadosAnime[a.status] || a.status}*_`,
    a.seasonYear && `- _Año: *${a.seasonYear}*_`,
    a.averageScore && `- _Puntuación: *${a.averageScore}/100*_ ⭐`,
    a.genres?.length && `- _Géneros: ${a.genres.map(g => generos[g] || g).join(', ')}_`
  ]) + (descripcion ? `\n\n_${descripcion}_` : '') + `\n\n${a.siteUrl}`
  return conn.sendMessage(m.chat, { image: { url: a.coverImage.large }, caption: texto2 }, { quoted: m })
}

async function personaje(m, conn, texto) {
  const c = (await anilist(`query ($s: String) { Character(search: $s) { name { full native } image { large } description(asHtml: false) gender age media(perPage: 3, sort: POPULARITY_DESC) { nodes { title { romaji english } } } siteUrl } }`, { s: texto })).data?.Character
  if (!c) {
    await m.reply('_No encontré ese personaje._ 🍥')
    return false
  }
  const descripcion = cortar(await traducir(sinFicha(sinHtml(c.description))), 700)
  const obras = (c.media?.nodes || []).map(n => n.title.english || n.title.romaji)
  const texto2 = lineas([
    `- _*${c.name.full}*${c.name.native ? ` (${c.name.native})` : ''}_ 🍥`,
    c.gender && `- _Género: *${{ Male: 'Masculino', Female: 'Femenino' }[c.gender] || c.gender}*_`,
    c.age && `- _Edad: *${c.age}*_`,
    obras.length && `- _Aparece en: ${obras.join(', ')}_`
  ]) + (descripcion ? `\n\n_${descripcion}_` : '') + `\n\n${c.siteUrl}`
  return conn.sendMessage(m.chat, { image: { url: c.image.large }, caption: texto2 }, { quoted: m })
}

const redesStalk = { ig: 'ig', instagram: 'ig', tt: 'tt', tiktok: 'tt', gh: 'gh', github: 'gh', yt: 'yt', youtube: 'yt' }

async function conFoto(conn, m, foto, texto) {
  if (foto) {
    try {
      return await conn.sendMessage(m.chat, { image: { url: foto }, caption: texto }, { quoted: m })
    } catch {}
  }
  return m.reply(texto)
}

async function stalk(m, conn, red, usuario, usedPrefix) {
  usuario = (usuario || '').replace(/^@/, '').trim()
  if (!red || !usuario) {
    await m.reply(`- _Usa *${usedPrefix}stalk <red> <usuario>*_ 🕵️\n- _Redes: *ig*, *tt*, *gh* (GitHub) y *yt* (YouTube)._\n- _Ejemplo: *${usedPrefix}stalk ig leomessi*_`)
    return false
  }

  if (red === 'gh') {
    let u
    try {
      u = await getJson(`https://api.github.com/users/${encodeURIComponent(usuario)}`, { headers: { ...identidad, Accept: 'application/vnd.github+json' }, timeout: 20_000 })
    } catch {
      await m.reply('_Ese usuario de GitHub no existe._ 🕵️')
      return false
    }
    return conFoto(conn, m, u.avatar_url, lineas([
      `- _*${u.name || u.login}* (@${u.login})_ 🐙`,
      u.bio && `- _${cortar(u.bio, 200)}_`,
      `- _Repositorios: *${u.public_repos}*_`,
      `- _Seguidores: *${cifra(u.followers)}* · Siguiendo: *${cifra(u.following)}*_`,
      `- _Creado: *${new Date(u.created_at).toLocaleDateString('es')}*_`,
      u.html_url
    ]))
  }

  try {
    if (red === 'ig') {
      const u = await lolhuman(`stalkig/${encodeURIComponent(usuario)}`)
      return conFoto(conn, m, u.photo_profile, lineas([
        `- _*${u.fullname || u.username}*${u.fullname ? ` (${u.username})` : ''}_ 📸`,
        u.bio && `- _${cortar(u.bio, 300)}_`,
        `- _Publicaciones: *${cifra(u.posts)}*_`,
        `- _Seguidores: *${cifra(u.followers)}* · Siguiendo: *${cifra(u.following)}*_`,
        `https://instagram.com/${usuario}`
      ]))
    }
    if (red === 'tt') {
      const u = await lolhuman(`stalktiktok/${encodeURIComponent(usuario)}`)
      return conFoto(conn, m, u.user_picture, lineas([
        `- _*${u.nickname || u.username}* (@${u.username})${u.verified ? ' ✔️' : ''}_ 🎵`,
        u.bio && `- _${cortar(u.bio, 300)}_`,
        `- _Seguidores: *${cifra(u.followers)}* · Siguiendo: *${cifra(u.followings)}*_`,
        `- _Me gusta: *${cifra(u.likes)}* · Videos: *${cifra(u.video)}*_`,
        `https://tiktok.com/@${u.username}`
      ]))
    }
    const canal = (await lolhuman('ytchannel', { query: usuario }))?.[0]
    if (!canal) throw new Error('sin canal')
    return conFoto(conn, m, canal.channel_picture?.high?.url, lineas([
      `- _*${canal.channel_name}*_ ▶️`,
      canal.channel_about && `- _${cortar(canal.channel_about, 300)}_`,
      canal.channel_created && `- _Creado: *${new Date(canal.channel_created).toLocaleDateString('es')}*_`,
      `https://youtube.com/channel/${canal.channel_id}`
    ]))
  } catch (e) {
    console.error(`❌ stalk ${red}:`, e.message)
    await m.reply('_No encontré ese usuario o su cuenta es privada._ 🕵️')
    return false
  }
}

async function freeFire(m, texto, usedPrefix) {
  const id = texto.replace(/\D/g, '')
  if (!id) {
    await m.reply(`_Escribe el ID de Free Fire, por ejemplo: *${usedPrefix}ff 570098876*_ 🔥`)
    return false
  }
  try {
    const nombre = await lolhuman(`freefire/${id}`)
    return m.reply(`- _*ID:* ${id}_\n- _*Jugador:* ${nombre}_ 🔥`)
  } catch {
    await m.reply('_No encontré ningún jugador con ese ID._ 🔥')
    return false
  }
}

async function mobileLegends(m, texto, usedPrefix) {
  const [id, servidor] = texto.match(/\d+/g) || []
  if (!id || !servidor) {
    await m.reply(`_Escribe el ID y el servidor de Mobile Legends, por ejemplo: *${usedPrefix}ml 84830127 2169*_ ⚔️`)
    return false
  }
  try {
    const nombre = await lolhuman(`mobilelegend/${id}/${servidor}`)
    return m.reply(`- _*ID:* ${id} (${servidor})_\n- _*Jugador:* ${nombre}_ ⚔️`)
  } catch {
    await m.reply('_No encontré ningún jugador con ese ID y servidor._ ⚔️')
    return false
  }
}

async function minecraft(m, conn, texto) {
  const ip = texto.split(/\s+/)[0].replace(/^https?:\/\//, '')
  let s = await getJson(`https://api.mcsrvstat.us/3/${encodeURIComponent(ip)}`, { headers: identidad, timeout: 20_000 })
  let bedrock = false
  if (!s.online) {
    const b = await getJson(`https://api.mcsrvstat.us/bedrock/3/${encodeURIComponent(ip)}`, { headers: identidad, timeout: 20_000 }).catch(() => ({}))
    if (b.online) [s, bedrock] = [b, true]
  }
  if (!s.online) {
    await m.reply(`_El servidor *${ip}* está apagado o no existe._ ⛏️`)
    return false
  }
  const texto2 = lineas([
    `- _*${ip}*${bedrock ? ' (Bedrock)' : ''} está en línea_ 🟢`,
    s.version && `- _Versión: *${cortar(String(s.version), 60)}*_`,
    s.players && `- _Jugadores: *${s.players.online}/${s.players.max}*_ 👥`,
    s.motd?.clean?.length && `- _${s.motd.clean.map(l => l.trim()).filter(Boolean).join(' · ')}_`
  ])
  const icono = s.icon?.startsWith('data:image') ? Buffer.from(s.icon.split(',')[1], 'base64') : null
  if (icono) return conn.sendMessage(m.chat, { image: icono, caption: texto2 }, { quoted: m })
  return m.reply(texto2)
}

const sinTexto = {
  letra: (p, c) => `_Escribe qué buscar, por ejemplo: *${p + c} despacito*_`,
  wiki: () => '_Escribe el tema que quieres buscar en Wikipedia._ 📚',
  clima: () => '_Escribe la ciudad de la que quieres ver el clima._ 🌦️',
  google: () => '_Escribe lo que quieres buscar en Google._ 🔎',
  celular: (p, c) => `_Escribe el modelo del celular, por ejemplo: *${p + c} redmi note 14*_ 📱`,
  acordes: (p, c) => `_Escribe la canción, por ejemplo: *${p + c} despacito*_ 🎸`,
  anime: () => '_Escribe el nombre del anime._ 🍥',
  personaje: () => '_Escribe el nombre del personaje._ 🍥',
  mc: (p, c) => `_Escribe la IP del servidor, por ejemplo: *${p + c} mc.hypixel.net*_ ⛏️`
}
const tipos = {
  lyrics: 'letra', wikipedia: 'wiki', tiempo: 'clima',
  buscar: 'google',
  cel: 'celular', specs: 'celular',
  chord: 'acordes', chords: 'acordes',
  animeinfo: 'anime',
  character: 'personaje',
  igstalk: 'stalk', ttstalk: 'stalk', tiktokstalk: 'stalk', ghstalk: 'stalk', ytstalk: 'stalk',
  freefire: 'ff', ffstalk: 'ff',
  mlstalk: 'ml', mobilelegends: 'ml',
  mcserver: 'mc', minecraft: 'mc'
}
const tipoDe = command => tipos[command] || command
const necesitaLolhuman = ['google', 'acordes', 'ff', 'ml']

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  const tipo = tipoDe(command)
  const texto = (text || '').trim()

  if (tipo === 'stalk') {
    const directo = { igstalk: 'ig', ttstalk: 'tt', tiktokstalk: 'tt', ghstalk: 'gh', ytstalk: 'yt' }[command]
    const red = directo || redesStalk[(args[0] || '').toLowerCase()]
    const usuario = directo ? texto : args.slice(1).join(' ')
    if ((red === 'ig' || red === 'tt' || red === 'yt') && !hayLolhuman()) {
      await m.reply('_Este comando todavía no está configurado._')
      return false
    }
    if (red && usuario) await m.espera('🕵️')
    return stalk(m, conn, red, usuario, usedPrefix)
  }

  if (tipo === 'ff' || tipo === 'ml') {
    if (!hayLolhuman()) {
      await m.reply('_Este comando todavía no está configurado._')
      return false
    }
    await m.espera('🎮')
    return tipo === 'ff' ? freeFire(m, texto, usedPrefix) : mobileLegends(m, texto, usedPrefix)
  }

  if (!texto) {
    await m.reply(sinTexto[tipo](usedPrefix, command))
    return false
  }
  if (necesitaLolhuman.includes(tipo) && !hayLolhuman()) {
    await m.reply('_Este comando todavía no está configurado._')
    return false
  }

  await m.espera('🔍')
  try {
    if (tipo === 'letra') return await letra(m, texto)
    if (tipo === 'wiki') return await wiki(m, conn, texto)
    if (tipo === 'google') return await google(m, texto)
    if (tipo === 'celular') return await celular(m, conn, texto)
    if (tipo === 'acordes') return await acordes(m, texto)
    if (tipo === 'anime') return await animeInfo(m, conn, texto)
    if (tipo === 'personaje') return await personaje(m, conn, texto)
    if (tipo === 'mc') return await minecraft(m, conn, texto)
    return await clima(m, texto)
  } catch (e) {
    console.error(`❌ ${tipo}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [
  'letra', 'lyrics', 'wiki', 'wikipedia', 'clima', 'tiempo',
  'google', 'buscar', 'celular', 'cel', 'specs', 'acordes', 'chord', 'chords',
  'anime', 'animeinfo', 'personaje', 'character',
  'stalk', 'igstalk', 'ttstalk', 'tiktokstalk', 'ghstalk', 'ytstalk',
  'ff', 'freefire', 'ffstalk', 'ml', 'mlstalk', 'mobilelegends', 'mc', 'mcserver', 'minecraft'
]

export default handler
