import { createSticker } from '../lib/sticker.js'

const isMedia = x => x && /^(image|video)\//.test(x.mimetype || '')

let handler = async (m, { conn }) => {
  // Imagen o video directo, o respondido
  const src = isMedia(m) ? m : isMedia(m.quoted) ? m.quoted : null

  if (!src) {
    await m.reply('_Manda o responde a una imagen o video para hacer un sticker._')
    return false // no cuenta como uso (sin exp ni cobro)
  }

  const isVideo = src.mimetype.startsWith('video/')

  if (isVideo && (src.msg?.seconds || 0) > 10) {
    await m.reply('_El video es muy largo, máx 10s._')
    return false
  }

  if (isVideo) await m.react('⏳') // el sticker de video tarda unos segundos

  try {
    const sticker = await createSticker(await src.download(), { isVideo })
    // Ojo: no ponerle contextInfo.externalAdReply (tarjeta de preview): WhatsApp descarta el sticker sin avisar
    await conn.sendMessage(m.chat, { sticker }, { quoted: m })
    if (isVideo) await m.react('✅')
  } catch (e) {
    console.error('❌ Error creando sticker:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e)
    if (isVideo) await m.react('❌')
    await m.reply('_Error creando el sticker._')
    return false
  }
}

handler.help = ['s', 'sticker']
handler.tags = ['stickers']
handler.command = /^(s|sticker|stiker)$/i

export default handler
