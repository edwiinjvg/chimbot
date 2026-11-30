const envolturasVerUnaVez = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']
const tiposMedia = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio' }

// Ids de los que ya se revelaron, para no mandarlos dos veces
const revelados = new Set()

function hasViewOnceWrapper(message) {
  if (!message) return false
  if (envolturasVerUnaVez.some(k => message[k])) return true
  if (message.ephemeralMessage) return hasViewOnceWrapper(message.ephemeralMessage.message)
  return false
}

// Si el mensaje (o el que cita) es de "ver una vez", devuelve { tipo, msg, id, download }
export function buscarVerUnaVez(m) {
  const mediaType = tiposMedia[m.mtype]
  if (mediaType && (m.msg?.viewOnce || hasViewOnceWrapper(m.message))) {
    return { tipo: mediaType, msg: m.msg, id: m.id, download: m.download }
  }

  // WhatsApp ya no le manda la foto de "ver una vez" al bot (es un dispositivo vinculado),
  // pero cuando alguien la responde, la respuesta trae una copia de la foto citada
  const ctx = m.msg?.contextInfo
  if (!ctx?.quotedMessage || !m.quoted) return null
  const qMedia = tiposMedia[m.quoted.mtype]
  if (!qMedia) return null
  if (!m.quoted.msg?.viewOnce && !hasViewOnceWrapper(ctx.quotedMessage)) return null
  return { tipo: qMedia, msg: m.quoted.msg, id: m.quoted.key.id, download: m.quoted.download, citado: true }
}

export async function revelar(sock, m, vo) {
  const buffer = await vo.download()
  const caption = vo.msg.caption || ''

  if (vo.tipo === 'audio') {
    await sock.sendMessage(m.chat, { text: '👀 *View Once reventado*' }, { quoted: m })
    await sock.sendMessage(m.chat, {
      audio: buffer,
      mimetype: vo.msg.mimetype || 'audio/ogg; codecs=opus',
      ptt: !!vo.msg.ptt
    }, { quoted: m })
    return
  }

  await sock.sendMessage(m.chat, {
    [vo.tipo]: buffer,
    caption: `👀 *View Once reventado*${caption ? `\n\n${caption}` : ''}`
  }, { quoted: m })
}

// Reenvía las fotos/videos/audios de "ver una vez" cuando el grupo tiene antiviewonce activo
export default async function antiviewonceEvent(sock, m) {
  try {
    if (m.fromMe) return

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antiviewonce) return

    const vo = buscarVerUnaVez(m)
    if (!vo || revelados.has(vo.id)) return

    revelados.add(vo.id)
    if (revelados.size > 500) revelados.delete(revelados.values().next().value)

    await revelar(sock, m, vo)
  } catch (e) {
    console.error('❌ Error antiviewonce:', e.message)
  }
}
