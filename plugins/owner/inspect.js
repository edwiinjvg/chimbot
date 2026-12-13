import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { downloadMediaMessage, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import { mensajeGuardado } from '../../lib/events/antidelete.js'
import { stickersEnviados, leerExif, enviarStickerAudio, enviarStickerArmado, reenviarStickerAudio } from '../../lib/sticker.js'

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

async function probar(conn, m, mensaje, archivos) {
  const paso = async (titulo, enviar) => {
    await conn.sendMessage(m.chat, { text: titulo })
    await enviar().catch(e => conn.sendMessage(m.chat, { text: `_Falló: ${e.message}_` }))
  }
  if (mensaje.stickerAudioBytes) await paso('- _*1.* Copia exacta del original._ 🔁', () => reenviarStickerAudio(conn, m.chat, mensaje.stickerMessage, mensaje.stickerAudioBytes))
  else await conn.sendMessage(m.chat, { text: '- _*1.* No tengo el original guardado, así que no puedo hacer la copia exacta._' })
  await paso('- _*2.* Los mismos archivos, subidos por el bot._ 📤', async () => {
    const opciones = { upload: conn.waUploadToServer }
    const { stickerMessage: subido } = await prepareWAMessageMedia({ sticker: archivos.webp }, opciones)
    const { audioMessage: audio } = await prepareWAMessageMedia({ audio: archivos.audio, mimetype: mensaje.stickerAudio.mimetype }, opciones)
    const sticker = copiar(mensaje.stickerMessage, subido)
    delete sticker.firstFrameLength
    delete sticker.firstFrameSidecar
    sticker.stickerSentTs = Date.now()
    await enviarStickerArmado(conn, m.chat, sticker, copiar(mensaje.stickerAudio, audio))
  })
  await paso('- _*3.* Armado como lo hace .sa._ 🛠️', () => enviarStickerAudio(conn, m.chat, archivos.webp, archivos.audio, { animado: Boolean(mensaje.stickerMessage?.isAnimated) }))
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
