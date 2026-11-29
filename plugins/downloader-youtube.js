import yts from 'yt-search'
import { enviarYoutube } from '../lib/helpers/youtube.js'

const comandosAudio = ['play', 'ytmp3', 'yt']
const comandosVideo = ['play2', 'ytmp4', 'yt2']

// Busca el video (o lo lee del link) y lo descarga con yt-dlp (ver lib/helpers/youtube.js)
let handler = async (m, { conn, args, text, command }) => {
  if (!text) return m.reply('_Escribe lo que quieres buscar._')

  const isAudio = comandosAudio.includes(command)

  await m.espera() // ⏳ y al terminar ✅ / ❌ (lo pone el handler)
  try {
    // ======================
    // BUSCAR (o datos del link)
    // ======================
    let video

    if (!/youtube\.com|youtu\.be/.test(args[0])) {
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

    // ======================
    // DESCARGAR Y ENVIAR (false si el video es muy largo)
    // ======================
    return await enviarYoutube(conn, m, video, isAudio)
  } catch (e) {
    console.error('❌ youtube:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [...comandosAudio, ...comandosVideo]

export default handler
