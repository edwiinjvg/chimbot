import { normalizeMessageContent, downloadMediaMessage } from '@whiskeysockets/baileys'
import pino from 'pino'
import { jidFromMessage, jidNumber } from '../helpers/jid.js'
import { botCallado } from '../features.js'

const messageStore = new Map()
const medios = new Map()
const logger = pino({ level: 'silent' })
const tipos = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage']
const pesoMaximo = 15 * 1024 * 1024
const mediosMaximos = 40

function guardarMedio(msg) {
  const chat = msg.key.remoteJid
  if (!chat?.endsWith('@g.us') || msg.key.fromMe || !global.db?.data?.chats?.[chat]?.antidelete) return
  const m = normalizeMessageContent(msg.message) || {}
  const tipo = tipos.find(k => m[k])
  if (!tipo || Number(m[tipo].fileLength || 0) > pesoMaximo) return
  const descarga = downloadMediaMessage({ key: msg.key, message: m }, 'buffer', {}, { logger }).catch(() => null)
  medios.set(msg.key.id, descarga)
  descarga.then(b => { if (!b) medios.delete(msg.key.id) })
  while (medios.size > mediosMaximos) medios.delete(medios.keys().next().value)
}

export function storeMessage(msg) {
  try {
    if (!msg?.key?.id) return
    if (!msg.message) return

    messageStore.set(msg.key.id, msg)
    guardarMedio(msg)

    if (messageStore.size > 1000) {
      const firstKey = messageStore.keys().next().value
      messageStore.delete(firstKey)
      medios.delete(firstKey)
    }
  } catch (e) {
    console.error('❌ Error guardando mensaje:', e)
  }
}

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
      const tipo = tipos.find(k => m[k])

      let archivo = tipo ? await medios.get(update.key.id) : null
      if (tipo && !archivo) {
        archivo = await downloadMediaMessage({ key: original.key, message: m }, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }).catch(() => null)
      }

      if (archivo && tipo === 'imageMessage') {
        await sock.sendMessage(chatId, { image: archivo, caption: m.imageMessage.caption ? `${aviso}\n_*${m.imageMessage.caption}*_` : aviso, mentions: [sender] })
      } else if (archivo && tipo === 'videoMessage') {
        await sock.sendMessage(chatId, { video: archivo, gifPlayback: Boolean(m.videoMessage.gifPlayback), caption: m.videoMessage.caption ? `${aviso}\n_*${m.videoMessage.caption}*_` : aviso, mentions: [sender] })
      } else if (archivo) {
        await sock.sendMessage(chatId, { text: aviso, mentions: [sender] })
        await sock.sendMessage(chatId, tipo === 'stickerMessage'
          ? { sticker: archivo }
          : { audio: archivo, mimetype: m.audioMessage.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(m.audioMessage.ptt) })
      } else {
        const respaldo = texto || m.imageMessage?.caption || m.videoMessage?.caption || {
          imageMessage: '[Imagen]', videoMessage: '[Video]', stickerMessage: '[Sticker]', audioMessage: '[Audio]'
        }[tipo] || '[Mensaje]'
        await sock.sendMessage(chatId, { text: `${aviso}\n_*${respaldo}*_`, mentions: [sender] })
      }

      messageStore.delete(update.key.id)
      medios.delete(update.key.id)
    }
  } catch (e) {
    console.error('❌ Error en antidelete:', e)
  }
}
