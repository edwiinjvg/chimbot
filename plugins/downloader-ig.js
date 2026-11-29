import { descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'

// Descarga los videos de una publicación o reel de Instagram con yt-dlp (ver lib/helpers/ytdlp.js).
// Solo videos de cuentas públicas (yt-dlp no descarga las fotos de Instagram).
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*instagram\.com\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link del video o reel de Instagram que quieres descargar._')
  }

  await m.espera() // ⏳ y al terminar ✅ / ❌ (lo pone el handler)
  try {
    const archivos = await descargar(args[0], 'video', { varios: true }) // carruseles: hasta 10 videos

    for (const { buffer } of archivos) {
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
    }
  } catch (e) {
    console.error('❌ instagram:', e.message)
    if (e.privado) await m.reply(avisoPrivado('Instagram'))
    else if (/no video/i.test(e.message)) await m.reply('_Esa publicación no tiene videos. Solo puedo descargar videos y reels._')
    else await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['ig', 'instagram']

export default handler
