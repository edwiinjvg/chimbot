import { descargarYoutube } from './ytdlp.js'
import { mensajeCobro, mensajeSinDiamantes } from '../economia.js'

export const maxSegundos = 63 * 60

// .play <nombre>: se manda la miniatura y se espera a que quien lo pidió reaccione, por si salió otra canción.
// La descarga del audio empieza de una vez, así que al reaccionar casi siempre ya está lista.
const pendientes = new Map() // id del mensaje con los datos -> descarga pendiente
const esperaConfirmacion = 60_000

const reaccionar = (conn, chat, key, emoji) => conn.sendMessage(chat, { react: { text: emoji, key } }).catch(() => {})

async function mandarArchivo(conn, chat, quoted, archivo, title, isAudio) {
  if (isAudio) {
    await conn.sendMessage(chat, { audio: archivo, mimetype: 'audio/mp4', fileName: `${title}.m4a`, ptt: false }, { quoted })
  } else {
    await conn.sendMessage(chat, { video: archivo, mimetype: 'video/mp4', fileName: `${title}.mp4` }, { quoted })
  }
}

// Manda la miniatura con los datos y después el audio (m4a) o el video (mp4).
//   video: { url, title, timestamp, seconds, thumbnail } (lo que da yt-search)
//   confirmar: true para esperar la reacción antes de mandar el archivo
// Devuelve false si el video es muy largo (ya respondió al usuario). Si falla la descarga, lanza el error.
//   cobro: { user, precio, usedPrefix } para cobrar los diamantes al confirmar (si falla la descarga se devuelven)
export async function enviarYoutube(conn, m, video, isAudio, { confirmar = false, cobro = null } = {}) {
  if (video.seconds > maxSegundos) {
    await m.reply('_El video supera el límite de duración permitido (63 minutos)._')
    return false
  }

  const title = video.title || 'YouTube'

  // La descarga empieza ya, mientras se manda el mensaje con los datos (los videos esperan la confirmación porque pesan más)
  const descarga = !confirmar || isAudio ? descargarYoutube(video.url, isAudio ? 'audio' : 'video') : null
  descarga?.catch(() => {})

  const details = `
- _*Título:* ${title}_
- _*Duración:* ${video.timestamp || 'Desconocida'}_
- _*Tipo:* ${isAudio ? 'Audio' : 'Video'}_
- _*Fuente:* YouTube_${confirmar ? `\n\n- _Reacciona con 👍 para descargar${isAudio ? 'la' : 'lo'}._` : ''}`.trim()

  // Miniatura con los datos; si falla, solo el texto
  const miniatura = video.thumbnail || video.image
  let enviado
  try {
    if (!miniatura) throw new Error('sin miniatura')
    enviado = await conn.sendMessage(m.chat, { image: { url: miniatura }, caption: details }, { quoted: m })
  } catch {
    enviado = await conn.sendMessage(m.chat, { text: details }, { quoted: m })
  }

  if (confirmar && enviado?.key?.id) {
    const id = enviado.key.id
    pendientes.set(id, {
      sender: m.sender, senderPn: m.pn?.(m.sender), chat: m.chat, quoted: m, clave: enviado.key,
      video, title, isAudio, descarga, cobro,
      timer: setTimeout(() => pendientes.delete(id), esperaConfirmacion).unref()
    })
    return true
  }

  await mandarArchivo(conn, m.chat, m, await descarga, title, isAudio)
  return true
}

// Para handler.before: si m es la reacción de quien pidió la canción, la manda. Devuelve true si la atendió.
export async function confirmarReaccion(conn, m) {
  if (m.mtype !== 'reactionMessage' || m.fromMe) return false
  const p = pendientes.get(m.msg?.key?.id)
  if (!p) return false
  if (m.sender !== p.sender && m.pn?.(m.sender) !== p.senderPn) return true // reaccionó otra persona
  // Solo 👍 (con cualquier tono de piel) confirma; otra reacción o quitarla no hace nada
  if (!/^👍[\u{1F3FB}-\u{1F3FF}]?$/u.test(m.msg.text || '')) return true

  clearTimeout(p.timer)
  pendientes.delete(m.msg.key.id)

  // Se cobra al confirmar (pudo gastarse los diamantes mientras tanto)
  const c = p.cobro
  if (c) {
    if (c.user.diamonds < c.precio) {
      await conn.sendMessage(p.chat, { text: mensajeSinDiamantes(c.precio, c.user, c.usedPrefix) }, { quoted: p.quoted }).catch(() => {})
      return true
    }
    c.user.diamonds -= c.precio
  }

  await reaccionar(conn, p.chat, p.clave, global.reacciones?.espera ?? '⏳')
  try {
    const archivo = await (p.descarga ?? descargarYoutube(p.video.url, p.isAudio ? 'audio' : 'video'))
    await mandarArchivo(conn, p.chat, p.quoted, archivo, p.title, p.isAudio)
    await reaccionar(conn, p.chat, p.clave, global.reacciones?.listo ?? '✅')
    if (c) await conn.sendMessage(p.chat, { text: mensajeCobro(c.precio, c.user.diamonds) }, { quoted: p.quoted }).catch(() => {})
  } catch (e) {
    console.error('❌ youtube:', e.message)
    if (c) c.user.diamonds += c.precio
    await reaccionar(conn, p.chat, p.clave, global.reacciones?.error ?? '❌')
    await conn.sendMessage(p.chat, { text: global.messages.error }, { quoted: p.quoted }).catch(() => {})
  }
  return true
}
