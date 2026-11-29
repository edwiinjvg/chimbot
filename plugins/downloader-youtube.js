import yts from 'yt-search'
import { enviarYoutube } from '../lib/helpers/youtube.js'

const comandosAudio = ['play', 'ytmp3', 'yt']
const comandosVideo = ['play2', 'ytmp4', 'yt2']

// Busca el video (o lo lee del link) y lo descarga con yt-dlp (ver lib/helpers/youtube.js)
let handler = async (m, { conn, args, text, command }) => {
  if (!text) return m.reply('_Escribe lo que quieres buscar._')

  const isAudio = comandosAudio.includes(command)

  try {
    await m.react('⌛')

    // ======================
    // BUSCAR (o datos del link)
    // ======================
    let video

    if (!/youtube\.com|youtu\.be/.test(args[0])) {
      const search = await yts(text)
      video = search.videos?.[0]
      if (!video) {
        await m.react('❌')
        return m.reply('_No se encontraron resultados._')
      }
    } else {
      const url = args[0]
      const id = url.split('v=')[1]?.split('&')[0] || url.split('/').pop().split('?')[0]
      video = { ...(await yts({ videoId: id }).catch(() => null)), url }
    }

    // ======================
    // DESCARGAR Y ENVIAR
    // ======================
    const enviado = await enviarYoutube(conn, m, video, isAudio)
    await m.react(enviado ? '✅' : '❌')
  } catch (e) {
    console.error('❌ youtube:', e.message)
    await m.react('❌')
    await m.reply(global.messages.error)
  }
}

handler.help = ['play <texto>', 'play2 <texto>', 'ytmp3 <link>', 'ytmp4 <link>']
handler.tags = ['descargas']
handler.command = [...comandosAudio, ...comandosVideo]

export default handler
