import { normalizeMessageContent, downloadMediaMessage } from '@whiskeysockets/baileys'
import pino from 'pino'
import { jidFromMessage, jidNumber } from '../helpers/jid.js'
import { botCallado } from '../features.js'
import { enviarStickerAudio, reenviarStickerAudio } from '../sticker.js'

const messageStore = new Map()
const logger = pino({ level: 'silent' })

export function storeMessage(msg) {
  try {
    if (!msg?.key?.id) return
    if (!msg.message) return

    messageStore.set(msg.key.id, msg)

    if (messageStore.size > 1000) {
      const firstKey = messageStore.keys().next().value
      messageStore.delete(firstKey)
    }
  } catch (e) {
    console.error('❌ Error guardando mensaje:', e)
  }
}

export const mensajeGuardado = id => messageStore.get(id)

export const mensajesDe = (chat, max = 150) =>
  [...messageStore.values()].filter(msg => msg.key?.remoteJid === chat).slice(-max)

export async function antideleteEvent(sock, updates) {
  try {
    for (const update of updates) {
      if (!update?.key) continue
      if (!update.key.remoteJid?.endsWith('@g.us')) continue

      if (update.update?.message !== null) continue

      const chatId = update.key.remoteJid
      const chat = global.db?.data?.chats?.[chatId]
      if (!chat || !chat.antidelete || botCallado(sock, chatId)) continue

      const original = messageStore.get(update.key.id)
      if (!original || original.key.fromMe) continue

      const sender = jidFromMessage(original, sock.user?.id)
      if (!sender) continue

      const m = normalizeMessageContent(original.message) || {}
      const aviso = `_*@${jidNumber(sender)}* eliminó este mensaje:_`
      const texto = m.conversation || m.extendedTextMessage?.text
      const tipo = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'].find(k => m[k])

      let archivo = null
      if (tipo) {
        archivo = await downloadMediaMessage({ key: original.key, message: m }, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }).catch(() => null)
      }

      if (archivo && tipo === 'imageMessage') {
        await sock.sendMessage(chatId, { image: archivo, caption: m.imageMessage.caption ? `${aviso}\n_*${m.imageMessage.caption}*_` : aviso, mentions: [sender] })
      } else if (archivo && tipo === 'videoMessage') {
        await sock.sendMessage(chatId, { video: archivo, gifPlayback: Boolean(m.videoMessage.gifPlayback), caption: m.videoMessage.caption ? `${aviso}\n_*${m.videoMessage.caption}*_` : aviso, mentions: [sender] })
      } else if (archivo && tipo === 'documentMessage') {
        const d = m.documentMessage
        await sock.sendMessage(chatId, { document: archivo, mimetype: d.mimetype || 'application/octet-stream', fileName: d.fileName || 'documento', caption: d.caption ? `${aviso}\n_*${d.caption}*_` : aviso, mentions: [sender] })
      } else if (archivo && tipo === 'stickerMessage' && m.stickerAudio) {
        await sock.sendMessage(chatId, { text: aviso, mentions: [sender] })
        const reenviado = m.stickerAudioBytes && await reenviarStickerAudio(sock, chatId, m.stickerMessage, m.stickerAudioBytes).then(() => true, () => false)
        if (!reenviado) {
          const audio = await downloadMediaMessage({ key: original.key, message: { audioMessage: m.stickerAudio } }, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }).catch(() => null)
          const conAudio = audio && await enviarStickerAudio(sock, chatId, archivo, audio, { animado: Boolean(m.stickerMessage.isAnimated) }).then(() => true, () => false)
          if (!conAudio) await sock.sendMessage(chatId, { sticker: archivo })
        }
      } else if (archivo) {
        await sock.sendMessage(chatId, { text: aviso, mentions: [sender] })
        await sock.sendMessage(chatId, tipo === 'stickerMessage'
          ? { sticker: archivo }
          : { audio: archivo, mimetype: m.audioMessage.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(m.audioMessage.ptt) })
      } else {
        const respaldo = texto || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || {
          imageMessage: '[Imagen]', videoMessage: '[Video]', stickerMessage: '[Sticker]', audioMessage: '[Audio]', documentMessage: m.documentMessage?.fileName ? `[Documento: ${m.documentMessage.fileName}]` : '[Documento]'
        }[tipo] || '[Mensaje]'
        await sock.sendMessage(chatId, { text: `${aviso}\n_*${respaldo}*_`, mentions: [sender] })
      }

      messageStore.delete(update.key.id)
    }
  } catch (e) {
    console.error('❌ Error en antidelete:', e)
  }
}
