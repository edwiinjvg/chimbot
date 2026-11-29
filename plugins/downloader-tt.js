import { descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'

// Descarga un video de TikTok con yt-dlp (ver lib/helpers/ytdlp.js)
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*tiktok\.com\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video de TikTok que quieres descargar._')
  }

  await m.espera() // ⏳ y al terminar ✅ / ❌ (lo pone el handler)
  try {
    const [{ buffer }] = await descargar(args[0], 'video')
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
  } catch (e) {
    console.error('❌ tiktok:', e.message)
    await m.reply(e.privado ? avisoPrivado('TikTok') : global.messages.error)
    return false
  }
}

handler.command = ['tiktok', 'tt']

export default handler
