import yts from 'yt-search'
import { enviarYoutube, confirmarReaccion, bloqueoYoutube, avisoBloqueo } from '../lib/helpers/ytdlp.js'
import { precios, mensajeSinDiamantes } from '../lib/economia.js'
import { lolhuman, hayLolhuman } from '../lib/helpers/http.js'

const comandosAudio = ['play', 'ytmp3', 'yt']
const comandosVideo = ['play2', 'ytmp4', 'yt2']
const comandosSpotify = ['spotify', 'spotifydl']
const comandosCancion = ['quecancion', 'shazam', 'cancionquees', 'whatmusic']
const maxMbCancion = 15

const esLink = texto => /youtube\.com|youtu\.be/.test(texto || '')
const linkSpotify = texto => (texto || '').match(/https?:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/[A-Za-z0-9]+/i)?.[0]
const precio = command => comandosVideo.includes(command) ? precios.videoYoutube : precios.descarga
const duracion = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const esMedia = x => x && ['audioMessage', 'videoMessage'].includes(x.mtype)

async function sinLolhuman(m) {
  await m.reply(m.isOwner
    ? '_Falta la key de lolhuman: ponla en *global.lolhuman.key* de config.js y reinicia el bot._'
    : '_Este comando todavía no está configurado._')
  return false
}

async function enYoutube(titulo, artista, segundos) {
  const videos = (await yts(`${artista} ${titulo}`)).videos.slice(0, 8)
  return videos.find(v => segundos && Math.abs(v.seconds - segundos) <= 15) || videos[0]
}

async function spotify(conn, m, { text, user, usedPrefix }) {
  if (!hayLolhuman()) return sinLolhuman(m)
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply('_Escribe el nombre de la canción o pega un link de Spotify._ 🎧')
    return false
  }
  if (user.diamonds < precios.descarga) return m.reply(mensajeSinDiamantes(precios.descarga, user, usedPrefix))

  await m.espera('🎧')
  try {
    let link = linkSpotify(texto)
    if (!link) {
      link = (await lolhuman('spotifysearch', { query: texto }))?.[0]?.link
      if (!link) {
        await m.reply('_No encontré esa canción en Spotify._ 🎧')
        return false
      }
    }
    const pista = await lolhuman('spotify', { url: link })
    const video = await enYoutube(pista.title, pista.artists, pista.duration)
    if (!video) {
      await m.reply('_Encontré la canción, pero no la pude conseguir para descargarla._ 🎧')
      return false
    }
    return await enviarYoutube(conn, m, {
      ...video,
      title: pista.title,
      artista: pista.artists,
      timestamp: pista.duration ? duracion(pista.duration) : video.timestamp,
      thumbnail: pista.thumbnail || video.thumbnail
    }, true, { confirmar: true, cobro: { user, precio: precios.descarga, usedPrefix }, fuente: 'Spotify' })
  } catch (e) {
    console.error('❌ spotify:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

async function queCancion(conn, m, { user, usedPrefix }) {
  if (!hayLolhuman()) return sinLolhuman(m)
  const src = esMedia(m) ? m : esMedia(m.quoted) ? m.quoted : null
  if (!src) {
    await m.reply('_Responde a un audio, nota de voz o video donde suene la canción._ 🎧')
    return false
  }

  await m.espera('🎧')
  try {
    const archivo = await src.download()
    if (archivo.length > maxMbCancion * 1024 * 1024) {
      await m.reply(`_El archivo es muy pesado, mándame un pedazo de máximo *${maxMbCancion} MB*._`)
      return false
    }
    const esVideo = src.mtype === 'videoMessage'
    let datos
    try {
      datos = await lolhuman('musicsearch', {}, {
        archivos: { file: { buffer: archivo, mime: esVideo ? 'video/mp4' : (src.mimetype || 'audio/ogg').split(';')[0], nombre: esVideo ? 'cancion.mp4' : 'cancion.ogg' } }
      })
    } catch {
      datos = null
    }
    if (!datos?.title) {
      await m.reply('_No reconocí la canción, prueba con un pedazo donde se escuche mejor._ 🎧')
      return false
    }

    const artistas = (Array.isArray(datos.artists) ? datos.artists : [datos.artists]).filter(Boolean).join(', ')
    await m.reply([
      `- _*Canción:* ${datos.title}_ 🎵`,
      artistas && `- _*Artista:* ${artistas}_ 🎤`,
      datos.album && `- _*Álbum:* ${datos.album}_ 💿`,
      datos.release && `- _*Año:* ${String(datos.release).slice(0, 4)}_ 📅`
    ].filter(Boolean).join('\n'))

    if (user.diamonds < precios.descarga) return
    const video = await enYoutube(datos.title, artistas, datos.duration ? datos.duration / 1000 : 0).catch(() => null)
    if (!video) return
    await enviarYoutube(conn, m, { ...video, title: datos.title, artista: artistas }, true, {
      confirmar: true, cobro: { user, precio: precios.descarga, usedPrefix }
    })
  } catch (e) {
    console.error('❌ quecancion:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

let handler = async (m, { conn, args, text, command, user, usedPrefix }) => {
  if (comandosSpotify.includes(command)) return spotify(conn, m, { text, user, usedPrefix })
  if (comandosCancion.includes(command)) return queCancion(conn, m, { user, usedPrefix })

  if (!text) return m.reply('_Escribe lo que quieres buscar._')

  const isAudio = comandosAudio.includes(command)
  const conLink = esLink(args[0])

  if (!conLink && user.diamonds < precio(command)) return m.reply(mensajeSinDiamantes(precio(command), user, usedPrefix))

  await m.espera()
  try {
    let video

    if (!conLink) {
      const search = await yts(text)
      video = search.videos?.[0]
      if (!video) {
        await m.reply('_No se encontraron resultados._')
        return false
      }
    } else {
      const url = args[0]
      const id = url.split('v=')[1]?.split('&')[0] || url.split('/').pop().split('?')[0]
      video = { ...(await yts({ videoId: id }).catch(() => null)), url }
    }

    return await enviarYoutube(conn, m, video, isAudio, {
      confirmar: !conLink,
      cobro: conLink ? null : { user, precio: precio(command), usedPrefix }
    })
  } catch (e) {
    console.error('❌ youtube:', e.message)
    await m.reply(e.bloqueo || bloqueoYoutube(e.message) ? avisoBloqueo : global.messages.error)
    return false
  }
}

handler.command = [...comandosAudio, ...comandosVideo, ...comandosSpotify, ...comandosCancion]
handler.descarga = true

handler.diamonds = (m, { args, command }) => [...comandosAudio, ...comandosVideo].includes(command) && esLink(args[0]) ? precio(command) : 0

handler.before = (m, { conn }) => confirmarReaccion(conn, m)

export default handler
