import { getJson, traducir } from '../../lib/helpers/http.js'

const cortar = (texto, max) => texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, '') + '...' : texto
const lineas = filas => filas.filter(Boolean).join('\n')

const estadosAnime = { FINISHED: 'Finalizado', RELEASING: 'En emisión', NOT_YET_RELEASED: 'Próximamente', CANCELLED: 'Cancelado', HIATUS: 'En pausa' }
const generos = {
  Action: 'Acción', Adventure: 'Aventura', Comedy: 'Comedia', Drama: 'Drama', Ecchi: 'Ecchi', Fantasy: 'Fantasía', Horror: 'Terror',
  'Mahou Shoujo': 'Chicas mágicas', Mecha: 'Mecha', Music: 'Música', Mystery: 'Misterio', Psychological: 'Psicológico', Romance: 'Romance',
  'Sci-Fi': 'Ciencia ficción', 'Slice of Life': 'Recuentos de la vida', Sports: 'Deportes', Supernatural: 'Sobrenatural', Thriller: 'Suspenso'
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
    await m.reply(`_No encontré resultados para *${texto}* en AniList, inténtalo de nuevo._ 🔄`)
    return false
  }
  const descripcion = cortar(await traducir(sinHtml(a.description)), 700)
  const texto2 = lineas([
    `- _*${a.title.english || a.title.romaji}*_ 🌸`,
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
    await m.reply(`_No encontré resultados para *${texto}* en AniList, inténtalo de nuevo._ 🔄`)
    return false
  }
  const descripcion = cortar(await traducir(sinFicha(sinHtml(c.description))), 700)
  const obras = (c.media?.nodes || []).map(n => n.title.english || n.title.romaji)
  const texto2 = lineas([
    `- _*${c.name.full}*${c.name.native ? ` (${c.name.native})` : ''}_ 🌸`,
    c.gender && `- _Género: *${{ Male: 'Masculino', Female: 'Femenino' }[c.gender] || c.gender}*_`,
    c.age && `- _Edad: *${c.age}*_`,
    obras.length && `- _Aparece en: ${obras.join(', ')}_`
  ]) + (descripcion ? `\n\n_${descripcion}_` : '') + `\n\n${c.siteUrl}`
  return conn.sendMessage(m.chat, { image: { url: c.image.large }, caption: texto2 }, { quoted: m })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const esPersonaje = ['personaje', 'character'].includes(command)
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(esPersonaje ? `_Escribe *${usedPrefix + command} <nombre>* para buscar un personaje de anime._ 🌸` : `_Escribe *${usedPrefix + command} <nombre>* para buscar un anime._ 🌸`)
    return false
  }

  await m.espera('🔍')
  try {
    return esPersonaje ? await personaje(m, conn, texto) : await animeInfo(m, conn, texto)
  } catch (e) {
    console.error(`❌ ${esPersonaje ? 'personaje' : 'anime'}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['anime', 'animeinfo', 'personaje', 'character']

export default handler
