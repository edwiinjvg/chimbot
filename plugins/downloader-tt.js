import { descargar, AVISO_PRIVADO } from '../lib/helpers/ytdlp.js'

// Descarga un video de TikTok con yt-dlp (ver lib/helpers/ytdlp.js)
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*tiktok\.com\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video de TikTok que quieres descargar._')
  }

  try {
    await m.react('⌛')
    const [{ buffer }] = await descargar(args[0], 'video')
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    console.error('❌ tiktok:', e.message)
    await m.react('❌')
    await m.reply(e.privado ? AVISO_PRIVADO('TikTok') : global.messages.error)
  }
}

handler.help = ['tiktok <link>']
handler.tags = ['descargas']
handler.command = ['tiktok', 'tt']

export default handler
