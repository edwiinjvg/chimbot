import yts from 'yt-search'
import { enviarYoutube, confirmarReaccion } from '../lib/helpers/youtube.js'

const comandosAudio = ['play', 'ytmp3', 'yt']
const comandosVideo = ['play2', 'ytmp4', 'yt2']

// Busca el video (o lo lee del link) y lo descarga con yt-dlp (ver lib/helpers/youtube.js)
let handler = async (m, { conn, args, text, command }) => {
  if (!text) return m.reply('_Escribe lo que quieres buscar._')

  const isAudio = comandosAudio.includes(command)

  await m.espera()
  try {
    let video
    const conLink = /youtube\.com|youtu\.be/.test(args[0])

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

    // Buscando por nombre puede salir otra canción: se pide confirmar con una reacción. Con link no hace falta
    return await enviarYoutube(conn, m, video, isAudio, { confirmar: !conLink })
  } catch (e) {
    console.error('❌ youtube:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [...comandosAudio, ...comandosVideo]

// La reacción a la miniatura confirma la descarga
handler.before = (m, { conn }) => confirmarReaccion(conn, m)

export default handler
