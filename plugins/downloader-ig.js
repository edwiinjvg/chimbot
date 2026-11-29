import { descargar, AVISO_PRIVADO } from '../lib/helpers/ytdlp.js'

// Descarga los videos de una publicación o reel de Instagram con yt-dlp (ver lib/helpers/ytdlp.js).
// Solo videos de cuentas públicas (yt-dlp no descarga las fotos de Instagram).
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*instagram\.com\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video o reel de Instagram que quieres descargar._')
  }

  try {
    await m.react('⌛')
    const archivos = await descargar(args[0], 'video', { varios: true }) // carruseles: hasta 10 videos

    for (const { buffer } of archivos) {
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
    }
    await m.react('✅')
  } catch (e) {
    console.error('❌ instagram:', e.message)
    await m.react('❌')
    if (e.privado) return m.reply(AVISO_PRIVADO('Instagram'))
    if (/no video/i.test(e.message)) return m.reply('_Esa publicación no tiene videos. Solo puedo descargar videos y reels._')
    await m.reply(global.messages.error)
  }
}

handler.help = ['ig <link>']
handler.tags = ['descargas']
handler.command = ['ig', 'instagram']

export default handler
