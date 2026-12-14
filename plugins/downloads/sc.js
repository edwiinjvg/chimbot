import { precios, siHayTexto } from '../../lib/economy.js'
import { descargar, resultados } from '../../lib/helpers/ytdlp.js'

const completa = r => r.formatos.some(f => !/preview/i.test(f))

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const pedido = (text || '').trim()
  if (!pedido) { await m.reply(`_Descarga canciones de *SoundCloud* con *${usedPrefix + command} <nombre o link>*._ 🎧`); return false }

  const esLink = /^https?:\/\/\S*soundcloud\.com\//i.test(pedido)
  await m.espera(esLink ? undefined : '🔍')
  try {
    let url = pedido
    if (!esLink) {
      const opcion = (await resultados(`scsearch5:${pedido}`)).find(completa)
      if (!opcion) {
        await m.reply('_No encontré esa canción completa en SoundCloud, puede que solo esté en versión de pago._')
        return false
      }
      url = opcion.url
    }

    const [{ buffer, info }] = await descargar(url, 'audioCompleto')
    const titulo = info.title || 'SoundCloud'
    await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', fileName: `${titulo}.m4a`, ptt: false }, { quoted: m })
  } catch (e) {
    console.error('❌ soundcloud:', e.message)
    await m.reply(/requested format|no se generó|no .*formats|not available|preview|vpn|proxy|country|geo/i.test(e.message)
      ? '_No pude descargar esa canción completa, puede que sea de pago o no esté disponible en tu país._'
      : global.messages.error)
    return false
  }
}

handler.command = ['soundcloud', 'sc']
handler.descarga = true
handler.diamonds = siHayTexto(precios.descarga)

export default handler
