const envolturasVerUnaVez = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']
const tiposMedia = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio' }

function hasViewOnceWrapper(message) {
  if (!message) return false
  if (envolturasVerUnaVez.some(k => message[k])) return true
  if (message.ephemeralMessage) return hasViewOnceWrapper(message.ephemeralMessage.message)
  return false
}

// Reenvía las fotos/videos/audios de "ver una vez" cuando el grupo tiene antiviewonce activo
export default async function antiviewonceEvent(sock, m) {
  try {
    if (m.fromMe) return

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antiviewonce) return

    const mediaType = tiposMedia[m.mtype]
    if (!mediaType) return

    // Solo los de ver una vez (antes se reenviaba cualquier imagen o video)
    if (!m.msg?.viewOnce && !hasViewOnceWrapper(m.message)) return

    const buffer = await m.download()
    const caption = m.msg.caption || ''

    if (mediaType === 'audio') {
      await sock.sendMessage(m.chat, { text: '👀 *View Once reventado*' }, { quoted: m })
      await sock.sendMessage(m.chat, {
        audio: buffer,
        mimetype: m.msg.mimetype || 'audio/ogg; codecs=opus',
        ptt: !!m.msg.ptt
      }, { quoted: m })
      return
    }

    await sock.sendMessage(m.chat, {
      [mediaType]: buffer,
      caption: `👀 *View Once reventado*\n\n${caption}`
    }, { quoted: m })
  } catch (e) {
    console.error('❌ Error antiviewonce:', e)
  }
}
