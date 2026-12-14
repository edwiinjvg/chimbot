import { precios, siHayTexto } from '../../lib/economy.js'
import { publicacion, avisoPrivado } from '../../lib/helpers/ytdlp.js'

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!/^https?:\/\/\S*instagram\.com\//i.test(args[0] || '')) {
    await m.reply(`_Descarga publicaciones o reels de *Instagram* con *${usedPrefix + command} <link>*._ 📥`)
    return false
  }

  await m.espera()
  try {
    for (const { video, buffer } of await publicacion(args[0])) {
      await conn.sendMessage(m.chat, video ? { video: buffer, mimetype: 'video/mp4', caption: m.conCobro() } : { image: buffer, caption: m.conCobro() }, { quoted: m })
    }
  } catch (e) {
    console.error('❌ instagram:', e.message)
    if (e.privado) await m.reply(avisoPrivado('Instagram'))
    else await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['ig', 'instagram']
handler.descarga = true
handler.diamonds = siHayTexto(precios.descarga)

export default handler
