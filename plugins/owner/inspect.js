import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { downloadMediaMessage } from '@whiskeysockets/baileys'
import { mensajeGuardado } from '../../lib/events/antidelete.js'
import { stickersEnviados, leerExif, enviarStickerAudio, textToSticker } from '../../lib/sticker.js'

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
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=format_name,duration,start_time:stream=codec_name,sample_rate,channels,bit_rate,start_time', '-of', 'compact', archivo])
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

async function tono() {
  const salida = path.join(os.tmpdir(), crypto.randomUUID() + '.ogg')
  try {
    await run('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-ar', '48000', salida], { timeout: 60_000 })
    return await fs.promises.readFile(salida)
  } finally {
    fs.promises.rm(salida, { force: true })
  }
}

async function mitadDeCuadros(webp) {
  const { pages = 1, delay = [] } = await sharp(webp, { animated: true }).metadata()
  if (pages < 2) return webp
  const cuadros = []
  const tiempos = []
  for (let i = 0; i < pages; i += 2) {
    cuadros.push(await sharp(webp, { page: i }).png().toBuffer())
    tiempos.push((delay[i] || 66) + (delay[i + 1] || 0))
  }
  return sharp(cuadros, { join: { animated: true } }).webp({ loop: 0, delay: tiempos, quality: 50 }).toBuffer()
}

async function probar(conn, m, mensaje, archivos) {
  const animado = Boolean(mensaje.stickerMessage?.isAnimated)
  const paso = async (titulo, enviar) => {
    await conn.sendMessage(m.chat, { text: titulo })
    await enviar().catch(e => conn.sendMessage(m.chat, { text: `_Falló: ${e.message}_` }))
  }
  await paso('- _*1.* El mismo sticker y el mismo audio, sin citar ningún mensaje._ 🔁', () =>
    enviarStickerAudio(conn, m.chat, archivos.webp, archivos.audio, { animado }))
  await paso('- _*2.* Este sticker con otro audio (un pitido de 3 segundos)._ 🔔', async () =>
    enviarStickerAudio(conn, m.chat, archivos.webp, await tono(), { animado }))
  await paso('- _*3.* Este audio con otro sticker (uno quieto de texto)._ 🔤', async () =>
    enviarStickerAudio(conn, m.chat, await textToSticker('Prueba'), archivos.audio, { animado: false }))
  const liviano = await mitadDeCuadros(archivos.webp)
  await paso(`- _*4.* Este sticker con la mitad de cuadros (${Math.round(liviano.length / 1024)} KB en vez de ${Math.round(archivos.webp.length / 1024)} KB) y el mismo audio._ 🪶`, () =>
    enviarStickerAudio(conn, m.chat, liviano, archivos.audio, { animado }))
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
  if (args[0] === 'probar') {
    if (!archivos.webp || !archivos.audio) return m.reply('_No pude bajar el sticker o su audio, así que no puedo hacer la prueba._')
    await probar(conn, m, mensaje, archivos)
  }
}

handler.command = ['inspeccionar', 'inspect']
handler.owner = true

export default handler
