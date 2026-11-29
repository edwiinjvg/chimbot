import { webpToMp4 } from '../lib/sticker.js'

let handler = async (m, { conn }) => {
  if (m.quoted?.mtype !== 'stickerMessage') {
    await m.reply('_Responde a un sticker para convertirlo en un video._')
    return false
  }

  await m.reply('_Espera un momento..._')

  try {
    const video = await webpToMp4(await m.quoted.download())
    await conn.sendMessage(m.chat, { video }, { quoted: m })
  } catch (e) {
    if (e.message === 'static') {
      await m.reply('_Ese sticker no tiene movimiento, usa *.toimg* para convertirlo en imagen._')
    } else {
      console.error('❌ tomp4:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e)
      await m.reply(global.messages.error)
    }
    return false
  }
}

handler.help = ['tovideo']
handler.tags = ['stickers']
handler.command = ['tovideo', 'vid', 'mp4']
handler.registered = true

export default handler
