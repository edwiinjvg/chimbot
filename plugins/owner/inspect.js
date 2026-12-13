import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { downloadMediaMessage, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import { mensajeGuardado } from '../../lib/events/antidelete.js'
import { stickersEnviados, leerExif, ponerExif, addExif, aM4a, enviarStickerArmado } from '../../lib/sticker.js'

const run = promisify(execFile)

function resumir(v, nivel = 0) {
  if (v == null || nivel > 8) return undefined
  if (v instanceof Uint8Array) return `<${v.length} bytes>`
  if (typeof v === 'object' && typeof v.low === 'number' && typeof v.high === 'number') return String(v.toString())
  if (typeof v === 'string') return v.length > 60 ? v.slice(0, 60) + '…' : v
  if (typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(x => resumir(x, nivel + 1))
  const out = {}
  for (const [k, x] of Object.entries(v)) {
    const r = resumir(x, nivel + 1)
    if (r !== undefined && !(typeof r === 'object' && !Array.isArray(r) && !Object.keys(r).length)) out[k] = r
  }
  return out
}

const b64 = v => v ? Buffer.from(v).toString('base64') : '-'
const sha = b => crypto.createHash('sha256').update(b).digest('base64')

async function analizar(conn, key, mensaje) {
  const lineas = []
  const archivos = {}
  const bajar = message => downloadMediaMessage({ key, message }, 'buffer', {}, { reuploadRequest: conn.updateMediaMessage })
  if (mensaje.stickerMessage) {
    try {
      const webp = await bajar({ stickerMessage: mensaje.stickerMessage })
      archivos.webp = webp
      const { pages = 1, delay = [], width, pageHeight, height } = await sharp(webp, { animated: true }).metadata()
      const duracion = delay.reduce((a, b) => a + b, 0) / 1000
      lineas.push(`- _Sticker: ${webp.length} bytes, ${width}x${pageHeight || height}, ${pages} cuadros, ${duracion.toFixed(1)} s_`)
      lineas.push(`- _Datos del sticker:_\n\`\`\`${JSON.stringify(leerExif(webp) || {}, null, 1).slice(0, 1500)}\`\`\``)
    } catch (e) {
      lineas.push(`- _Sticker: no se pudo bajar (${e.message})_`)
    }
  }
  if (mensaje.stickerAudio) {
    const archivo = path.join(os.tmpdir(), crypto.randomUUID())
    try {
      const audio = await bajar({ audioMessage: mensaje.stickerAudio })
      archivos.audio = audio
      await fs.promises.writeFile(archivo, audio)
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=format_name,duration:stream=codec_name,sample_rate,channels,bit_rate', '-of', 'compact', archivo])
      lineas.push(`- _Audio: ${audio.length} bytes_\n\`\`\`${stdout.trim()}\`\`\``)
      const huella = archivos.webp && leerExif(archivos.webp)?.['sound-sha256']
      lineas.push(`- _Huellas del audio:_\n\`\`\`sound-sha256 = ${huella || '-'}\nsha256 bajado = ${sha(audio)}\nfileSha256    = ${b64(mensaje.stickerAudio.fileSha256)}\nfileEncSha256 = ${b64(mensaje.stickerAudio.fileEncSha256)}\`\`\``)
    } catch (e) {
      lineas.push(`- _Audio: no se pudo bajar o leer (${e.message})_`)
    } finally {
      fs.promises.rm(archivo, { force: true })
    }
  }
  return { texto: lineas.join('\n'), archivos }
}

const medios = ['url', 'directPath', 'mediaKey', 'fileSha256', 'fileEncSha256', 'fileLength', 'mediaKeyTimestamp']

function copiar(original, nuevo) {
  const copia = { ...original }
  for (const k of medios) copia[k] = nuevo[k]
  return copia
}

const tablaCrc = Array.from({ length: 256 }, (_, n) => {
  let r = n << 24
  for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1
  return r >>> 0
})

function crcOgg(bytes) {
  let crc = 0
  for (const b of bytes) crc = ((crc << 8) ^ tablaCrc[((crc >>> 24) ^ b) & 0xff]) >>> 0
  return crc
}

function retocarOgg(audio) {
  const tags = audio.indexOf('OpusTags')
  if (audio.toString('ascii', 0, 4) !== 'OggS' || tags < 0) return null
  const copia = Buffer.from(audio)
  const largo = copia.readUInt32LE(tags + 8)
  if (!largo) return null
  const pos = tags + 12 + largo - 1
  copia[pos] = copia[pos] === 0x2e ? 0x21 : 0x2e
  const inicio = copia.lastIndexOf('OggS', tags)
  const segmentos = copia[inicio + 26]
  let fin = inicio + 27 + segmentos
  for (let k = 0; k < segmentos; k++) fin += copia[inicio + 27 + k]
  copia.writeUInt32LE(0, inicio + 22)
  copia.writeUInt32LE(crcOgg(copia.subarray(inicio, fin)), inicio + 22)
  return copia
}

async function aOgg(audio) {
  const entrada = path.join(os.tmpdir(), crypto.randomUUID())
  const salida = entrada + '.ogg'
  await fs.promises.writeFile(entrada, audio)
  try {
    await run('ffmpeg', ['-y', '-i', entrada, '-vn', '-t', '10', '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-ar', '48000', '-application', 'voip', '-f', 'ogg', salida], { timeout: 60_000 })
    return await fs.promises.readFile(salida)
  } finally {
    fs.promises.rm(entrada, { force: true })
    fs.promises.rm(salida, { force: true })
  }
}

const conHuella = (webp, audio) => ponerExif(webp, { ...(leerExif(webp) || {}), 'sound-sha256': sha(audio) })

async function subir(conn, mensaje, webp, audio, mimetype) {
  const opciones = { upload: conn.waUploadToServer }
  const { stickerMessage } = await prepareWAMessageMedia({ sticker: webp }, opciones)
  const { audioMessage } = await prepareWAMessageMedia({ audio, mimetype, seconds: mensaje.stickerAudio.seconds }, opciones)
  return { stickerMessage, audioMessage }
}

async function comoOriginal(conn, m, mensaje, webp, audio, mimetype) {
  const { stickerMessage, audioMessage } = await subir(conn, mensaje, webp, audio, mimetype)
  const sticker = copiar(mensaje.stickerMessage, stickerMessage)
  delete sticker.firstFrameLength
  delete sticker.firstFrameSidecar
  sticker.stickerSentTs = Date.now()
  const sonido = copiar(mensaje.stickerAudio, audioMessage)
  sonido.mimetype = mimetype
  return enviarStickerArmado(conn, m.chat, sticker, sonido)
}

async function probar(conn, m, mensaje, archivos) {
  const retocado = retocarOgg(archivos.audio)
  if (!retocado) return m.reply('_Para esta prueba necesito un sticker cuyo audio sea ogg (en el análisis sale como "audio/ogg")._')
  const mime = mensaje.stickerAudio.mimetype
  const paso = async (titulo, enviar) => {
    await conn.sendMessage(m.chat, { text: titulo })
    await enviar().catch(e => conn.sendMessage(m.chat, { text: `_Falló: ${e.message}_` }))
  }
  await paso('- _*1.* El mismo audio, solo con otra huella._ 🔁', () =>
    comoOriginal(conn, m, mensaje, conHuella(archivos.webp, retocado), retocado, mime))
  await paso('- _*2.* Audio convertido por el bot a ogg._ 🎙️', async () => {
    const ogg = await aOgg(archivos.audio)
    await comoOriginal(conn, m, mensaje, conHuella(archivos.webp, ogg), ogg, 'audio/ogg; codecs=opus')
  })
  await paso('- _*3.* Audio convertido por el bot a m4a, como lo hace .sa._ 🎧', async () => {
    const { m4a } = await aM4a(archivos.audio)
    await comoOriginal(conn, m, mensaje, conHuella(archivos.webp, m4a), m4a, 'audio/mp4')
  })
  await paso('- _*4.* Los datos del mensaje como los pone .sa._ 🧾', async () => {
    const { stickerMessage, audioMessage } = await subir(conn, mensaje, conHuella(archivos.webp, retocado), retocado, mime)
    stickerMessage.isAnimated = Boolean(mensaje.stickerMessage.isAnimated)
    stickerMessage.width ||= 512
    stickerMessage.height ||= 512
    stickerMessage.stickerSentTs = Date.now()
    await enviarStickerArmado(conn, m.chat, stickerMessage, audioMessage)
  })
  await paso('- _*5.* El paquete y el autor del sticker como los pone .sa._ 🏷️', () =>
    comoOriginal(conn, m, mensaje, addExif(archivos.webp, undefined, undefined, { 'sound-sha256': sha(retocado) }), retocado, mime))
}

let handler = async (m, { conn, args }) => {
  if (!m.quoted) return m.reply('_Responde al mensaje que quieres inspeccionar._ 🔍')
  const guardado = mensajeGuardado(m.quoted.key.id)?.message
  const enviado = stickersEnviados.get(m.quoted.key.id)
  const mensaje = guardado || enviado || m.quoted.message
  const origen = guardado ? 'mensaje original' : enviado ? 'sticker enviado por el bot' : 'copia citada'
  const texto = JSON.stringify(resumir(mensaje), null, 1)
  await m.reply(`- _Origen: ${origen}_ 🔍\n\`\`\`${texto.slice(0, 5000)}\`\`\``)
  const { texto: analisis, archivos } = await analizar(conn, m.quoted.key, mensaje)
  if (analisis) await m.reply(analisis)
  if (['probar', 'rearmar'].includes(args[0])) {
    if (!archivos.webp || !archivos.audio) return m.reply('_No pude bajar el sticker o su audio, así que no puedo hacer la prueba._')
    await probar(conn, m, mensaje, archivos)
  }
}

handler.command = ['inspeccionar', 'inspect']
handler.owner = true

export default handler
