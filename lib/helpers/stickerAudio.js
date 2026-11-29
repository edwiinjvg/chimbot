import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { proto, prepareWAMessageMedia, generateMessageIDV2 } from '@whiskeysockets/baileys'

const run = promisify(execFile)
export const maxSegundos = 10

// Sticker con audio: Message.audioStickerMessage (134) -> FutureProofMessage.message (1)
//   -> Message.stickerMessage (26) -> StickerMessage.audioMessage (26).
// Baileys todavía no conoce esos campos, así que el mensaje se arma en bytes.

const varint = n => {
  const out = []
  while (n > 127) { out.push((n & 0x7f) | 0x80); n = Math.floor(n / 128) }
  out.push(n)
  return Buffer.from(out)
}
const campo = (num, bytes) => Buffer.concat([varint(num * 8 + 2), varint(bytes.length), Buffer.from(bytes)])

function armarBytes(stickerMessage, audioMessage) {
  const sticker = Buffer.from(proto.Message.StickerMessage.encode(stickerMessage).finish())
  const audio = proto.Message.AudioMessage.encode(audioMessage).finish()
  return campo(134, campo(1, campo(26, Buffer.concat([sticker, campo(26, audio)]))))
}

// Baileys convierte los mensajes a bytes con proto.Message.encode: para los nuestros (con la marca)
// se entregan los bytes ya armados, también dentro del deviceSentMessage que va a tus otros dispositivos.
const marca = Symbol('stickerAudio')
let parcheado = false

function parchearEncode() {
  if (parcheado) return
  parcheado = true
  const original = proto.Message.encode.bind(proto.Message)
  const listo = bytes => ({ finish: () => bytes })

  proto.Message.encode = (msg, writer) => {
    if (!writer && msg?.[marca]) return listo(msg[marca])

    const dsm = msg?.deviceSentMessage
    if (!writer && dsm?.message?.[marca]) {
      const { deviceSentMessage, ...resto } = msg
      const interno = Buffer.concat([
        dsm.destinationJid ? campo(1, Buffer.from(dsm.destinationJid)) : Buffer.alloc(0),
        campo(2, dsm.message[marca]),
        dsm.phash ? campo(3, Buffer.from(dsm.phash)) : Buffer.alloc(0)
      ])
      return listo(Buffer.concat([Buffer.from(original(resto).finish()), campo(31, interno)]))
    }
    return original(msg, writer)
  }
}

const temporal = ext => path.join(os.tmpdir(), `${crypto.randomUUID()}.${ext}`)

// ¿El video trae sonido? (pista de audio que no sea puro silencio)
export async function tieneSonido(video) {
  const archivo = temporal('mp4')
  await fs.promises.writeFile(archivo, video)
  try {
    const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', archivo])
    if (!stdout.trim()) return false
    const { stderr } = await run('ffmpeg', ['-i', archivo, '-t', String(maxSegundos), '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { timeout: 60_000 })
    const max = /max_volume:\s*(-?[\d.]+) dB/.exec(stderr)
    return !!max && Number(max[1]) > -50
  } catch {
    return false
  } finally {
    fs.promises.rm(archivo, { force: true })
  }
}

// Cualquier audio o video -> OGG/Opus de máx. 10 s (lo que usa WhatsApp)
async function aOpus(buffer) {
  const entrada = temporal('in')
  const salida = temporal('ogg')
  await fs.promises.writeFile(entrada, buffer)
  try {
    await run('ffmpeg', ['-y', '-i', entrada, '-vn', '-t', String(maxSegundos), '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida], { timeout: 60_000, windowsHide: true })
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', salida])
    return { ogg: await fs.promises.readFile(salida), segundos: Math.max(1, Math.min(maxSegundos, Math.round(Number(stdout) || 1))) }
  } finally {
    fs.promises.rm(entrada, { force: true })
    fs.promises.rm(salida, { force: true })
  }
}

// Manda un sticker que suena al tocarlo. Si WhatsApp no acepta el envío, manda el sticker y el audio
// por separado y devuelve false.
export async function enviarStickerAudio(sock, chat, webp, audio, { animado = false, quoted } = {}) {
  const { ogg, segundos } = await aOpus(audio)

  try {
    parchearEncode()
    const opciones = { upload: sock.waUploadToServer }
    const { stickerMessage } = await prepareWAMessageMedia({ sticker: webp }, opciones)
    const { audioMessage } = await prepareWAMessageMedia({ audio: ogg, mimetype: 'audio/ogg; codecs=opus' }, opciones)

    stickerMessage.isAnimated = animado
    stickerMessage.width ||= 512
    stickerMessage.height ||= 512
    audioMessage.seconds = segundos
    if (quoted?.key) {
      stickerMessage.contextInfo = {
        stanzaId: quoted.key.id,
        participant: quoted.key.participant || quoted.key.remoteJid,
        quotedMessage: quoted.message
      }
    }

    // stickerMessage va también a la vista para que Baileys lo envíe como sticker (mediatype)
    const mensaje = { stickerMessage, [marca]: armarBytes(stickerMessage, audioMessage) }
    await sock.relayMessage(chat, mensaje, { messageId: generateMessageIDV2(sock.user?.id) })
    return true
  } catch (e) {
    console.error('❌ sticker con audio:', e.message)
    await sock.sendMessage(chat, { sticker: webp }, { quoted })
    await sock.sendMessage(chat, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted })
    return false
  }
}
