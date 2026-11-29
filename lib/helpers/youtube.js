import { descargarYoutube } from './ytdlp.js'

// Envío de videos de YouTube: lo usan .play (downloader-youtube.js) y .yts (search-youtube.js)

export const MAX_SEGUNDOS = 63 * 60

// Manda la miniatura con los datos y después el audio (m4a) o el video (mp4).
//   video: { url, title, timestamp, seconds, thumbnail } (lo que da yt-search)
// Devuelve false si el video es muy largo (ya respondió al usuario). Si falla la descarga, lanza el error.
export async function enviarYoutube(conn, m, video, isAudio) {
  if (video.seconds > MAX_SEGUNDOS) {
    await m.reply('_El video supera el límite de duración permitido (63 minutos)._')
    return false
  }

  const title = video.title || 'YouTube'

  // La descarga empieza ya, mientras se manda el mensaje con los datos
  const descarga = descargarYoutube(video.url, isAudio ? 'audio' : 'video')
  descarga.catch(() => {}) // el error se maneja abajo al esperarla

  const details = `
- _*Título:* ${title}_
- _*Duración:* ${video.timestamp || 'Desconocida'}_
- _*Tipo:* ${isAudio ? 'Audio' : 'Video'}_
- _*Fuente:* YouTube_`.trim()

  // Miniatura del video con los datos como pie. Sin tarjeta externalAdReply: WhatsApp descarta
  // esos mensajes sin avisar. Si la miniatura falla, va solo el texto.
  const miniatura = video.thumbnail || video.image
  try {
    if (!miniatura) throw new Error('sin miniatura')
    await conn.sendMessage(m.chat, { image: { url: miniatura }, caption: details }, { quoted: m })
  } catch {
    await m.reply(details)
  }

  const archivo = await descarga

  if (isAudio) {
    await conn.sendMessage(m.chat, {
      audio: archivo,
      mimetype: 'audio/mp4',
      fileName: `${title}.m4a`,
      ptt: false
    }, { quoted: m })
  } else {
    await conn.sendMessage(m.chat, {
      video: archivo,
      mimetype: 'video/mp4',
      fileName: `${title}.mp4`
    }, { quoted: m })
  }
  return true
}
