import { descargar } from '../lib/helpers/ytdlp.js'

// SoundCloud con yt-dlp: .soundcloud <link> o .soundcloud <nombre de la canción> (la busca)
let handler = async (m, { conn, text }) => {
  const pedido = (text || '').trim()
  if (!pedido) return m.reply('_Escribe el nombre de la canción o el link de SoundCloud._')

  const esLink = /^https?:\/\/\S*soundcloud\.com\//i.test(pedido)
  await m.espera(esLink ? undefined : '🔍')
  try {
    const [{ buffer, info }] = await descargar(esLink ? pedido : `scsearch1:${pedido}`, 'audio')
    const titulo = info.title || 'SoundCloud'
    await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', fileName: `${titulo}.m4a`, ptt: false }, { quoted: m })
  } catch (e) {
    console.error('❌ soundcloud:', e.message)
    // Las canciones de pago (SoundCloud Go+) solo tienen una vista previa
    await m.reply(/no se generó|no .*formats|not available|preview|vpn|proxy|country|geo/i.test(e.message)
      ? '_No pude bajar esa canción, puede que sea de pago o no esté disponible en tu país._'
      : global.messages.error)
    return false
  }
}

handler.command = ['soundcloud', 'sc']

export default handler
