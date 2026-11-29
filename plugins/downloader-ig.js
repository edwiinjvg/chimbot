import { contenido, descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'
import { getBuffer } from '../lib/helpers/http.js'

// Instagram con yt-dlp: fotos, videos, reels y carruseles públicos (hasta 10 elementos, en el mismo orden)
let handler = async (m, { conn, args }) => {
  if (!/^https?:\/\/\S*instagram\.com\//i.test(args[0] || '')) {
    return m.reply('_Ingresa el link de la publicación o reel de Instagram que quieres descargar._')
  }

  await m.espera()
  try {
    const elementos = await contenido(args[0])

    // Los videos se bajan con yt-dlp (una sola vez para todo el carrusel); las fotos, directo del link
    const videos = new Map()
    if (elementos.some(e => e.video)) {
      const varios = elementos.length > 1
      const archivos = await descargar(args[0], 'video', { varios, saltarFotos: elementos.some(e => !e.video) })
      archivos.forEach(({ buffer, info }, i) => videos.set(varios ? info.playlist_index ?? i + 1 : 1, buffer))
    }

    let enviados = 0
    for (const e of elementos) {
      if (e.video) {
        const buffer = videos.get(e.indice)
        if (!buffer) continue
        await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
      } else {
        if (!e.foto) continue
        await conn.sendMessage(m.chat, { image: await getBuffer(e.foto) }, { quoted: m })
      }
      enviados++
    }
    if (!enviados) throw new Error('no se pudo bajar ningún elemento')
  } catch (e) {
    console.error('❌ instagram:', e.message)
    if (e.privado) await m.reply(avisoPrivado('Instagram'))
    else await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['ig', 'instagram']

export default handler
