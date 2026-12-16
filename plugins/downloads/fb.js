import { precios, ifText } from '../../lib/economy.js'
import { descargar, privateMsg } from '../../lib/helpers/ytdlp.js'
import { getBuffer, lolhuman, hasLolhuman } from '../../lib/helpers/http.js'

async function videoLolhuman(url) {
  if (!hasLolhuman()) return null
  const links = [].concat(await lolhuman('facebook', { url }, { timeout: 60_000 })).filter(Boolean)
  for (const link of links) {
    try {
      return await getBuffer(link, { timeout: 120_000 })
    } catch {}
  }
  return null
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!/^https?:\/\/\S*(facebook\.com|fb\.watch|fb\.com)\//i.test(args[0] || '')) {
    await m.reply(`_Descarga videos de *Facebook* con *${usedPrefix + command} <link>*._ 📥`)
    return false
  }

  await m.espera()
  try {
    let video
    try {
      video = (await descargar(args[0], 'video'))[0].buffer
    } catch (e) {
      if (e.privado) throw e
      video = await videoLolhuman(args[0]).catch(() => null)
      if (!video?.length) throw e
    }
    await conn.sendMessage(m.chat, { video, mimetype: 'video/mp4', caption: m.withCharge() }, { quoted: m })
  } catch (e) {
    console.error('❌ facebook:', e.message)
    await m.reply(e.privado ? privateMsg('Facebook') : global.messages.error)
    return false
  }
}

handler.command = ['facebook', 'fb', 'fbvideo']
handler.descarga = true
handler.diamonds = ifText(precios.descarga)

export default handler
