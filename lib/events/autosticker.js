import { createSticker } from '../sticker.js'

// Con autosticker activo, toda imagen o video corto que llegue al chat se vuelve sticker
export default async function autoStickerEvent(sock, m) {
  try {
    if (m.fromMe || !/^(image|video)\//.test(m.mimetype)) return

    const isVideo = m.mimetype.startsWith('video/')
    if (isVideo && (m.msg?.seconds || 0) > 10) return

    const sticker = await createSticker(await m.download(), { isVideo })
    await sock.sendMessage(m.chat, { sticker }, { quoted: m })
  } catch (e) {
    console.error('❌ Error autosticker:', e.message)
  }
}
