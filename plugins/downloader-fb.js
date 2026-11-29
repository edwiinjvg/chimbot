import { descargar, AVISO_PRIVADO } from '../lib/helpers/ytdlp.js'

// Descarga un video de Facebook con yt-dlp (ver lib/helpers/ytdlp.js).
// Solo videos públicos: si para verlo hay que iniciar sesión, no se puede.
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*(facebook\.com|fb\.watch|fb\.com)\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video de Facebook que quieres descargar._')
  }

  try {
    await m.react('⌛')
    const [{ buffer }] = await descargar(args[0], 'video')
    // Sin contextInfo.externalAdReply: WhatsApp descarta en silencio los mensajes con esa tarjeta
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    console.error('❌ facebook:', e.message)
    await m.react('❌')
    await m.reply(e.privado ? AVISO_PRIVADO('Facebook') : global.messages.error)
  }
}

handler.help = ['fb <link>']
handler.tags = ['descargas']
handler.command = ['facebook', 'fb', 'fbvideo']

export default handler
