import { descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'

// Descarga un video de Facebook con yt-dlp (ver lib/helpers/ytdlp.js).
// Solo videos públicos: si para verlo hay que iniciar sesión, no se puede.
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*(facebook\.com|fb\.watch|fb\.com)\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video de Facebook que quieres descargar._')
  }

  await m.espera() // ⏳ y al terminar ✅ / ❌ (lo pone el handler)
  try {
    const [{ buffer }] = await descargar(args[0], 'video')
    // Sin contextInfo.externalAdReply: WhatsApp descarta en silencio los mensajes con esa tarjeta
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
  } catch (e) {
    console.error('❌ facebook:', e.message)
    await m.reply(e.privado ? avisoPrivado('Facebook') : global.messages.error)
    return false
  }
}

handler.command = ['facebook', 'fb', 'fbvideo']

export default handler
