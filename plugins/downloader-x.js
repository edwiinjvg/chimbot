import { precios, siHayTexto } from '../lib/economia.js'
import { getJson, getBuffer } from '../lib/helpers/http.js'
import { publicacion, avisoPrivado } from '../lib/helpers/ytdlp.js'

// Twitter / X: fotos, videos y GIFs de tweets públicos, en el mismo orden del tweet.
// Se usa el servicio de los tweets insertados en otras páginas (cdn.syndication.twimg.com), que da todo sin iniciar sesión;
// yt-dlp no da las fotos, así que solo se usa si ese servicio falla.

// El "token" que pide el servicio se calcula con el id del tweet (igual que el widget oficial)
const token = id => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '')

async function mediosTweet(id) {
  const tweet = await getJson(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=es&token=${token(id)}`)
  return (tweet?.mediaDetails || []).map(medio => {
    if (medio.type === 'photo') return { tipo: 'foto', url: `${medio.media_url_https}?name=orig` }
    const mp4 = (medio.video_info?.variants || [])
      .filter(v => v.content_type === 'video/mp4')
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0]
    return mp4 ? { tipo: medio.type === 'animated_gif' ? 'gif' : 'video', url: mp4.url } : null
  }).filter(Boolean)
}

let handler = async (m, { conn, args }) => {
  const id = (args[0] || '').match(/^https?:\/\/\S*(?:twitter\.com|x\.com)\/\S+\/status\/(\d+)/i)?.[1]
  if (!id) { await m.reply('_Ingresa el link del tweet que quieres descargar._'); return false }

  await m.espera()
  try {
    const medios = await mediosTweet(id).catch(() => [])
    if (medios.length) {
      for (const { tipo, url } of medios) {
        const buffer = await getBuffer(url, { timeout: 2 * 60_000 })
        await conn.sendMessage(m.chat, tipo === 'foto'
          ? { image: buffer }
          : { video: buffer, mimetype: 'video/mp4', ...(tipo === 'gif' ? { gifPlayback: true } : {}) }, { quoted: m })
      }
      return
    }

    for (const { video, buffer } of await publicacion(args[0], { maximo: 4 })) {
      await conn.sendMessage(m.chat, video ? { video: buffer, mimetype: 'video/mp4' } : { image: buffer }, { quoted: m })
    }
  } catch (e) {
    console.error('❌ twitter:', e.message)
    if (e.privado) await m.reply(avisoPrivado('X'))
    // Los tweets +18 también caen aquí: X no los muestra sin iniciar sesión
    else if (/ningún elemento/.test(e.message)) await m.reply('_Ese tweet no tiene fotos ni videos, ya no existe o tiene contenido +18 (X no deja descargarlo sin iniciar sesión)._')
    else await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['x', 'twitter', 'tw', 'xdl']
handler.diamonds = siHayTexto(precios.descarga)

export default handler
