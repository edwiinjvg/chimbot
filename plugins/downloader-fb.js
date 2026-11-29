import { descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'

// Facebook con yt-dlp (solo videos públicos)
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*(facebook\.com|fb\.watch|fb\.com)\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video de Facebook que quieres descargar._')
  }

  await m.espera()
  try {
    const [{ buffer }] = await descargar(args[0], 'video')
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
  } catch (e) {
    console.error('❌ facebook:', e.message)
    await m.reply(e.privado ? avisoPrivado('Facebook') : global.messages.error)
    return false
  }
}

handler.command = ['facebook', 'fb', 'fbvideo']

export default handler
