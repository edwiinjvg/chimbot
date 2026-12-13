import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { downloadMediaMessage } from '@whiskeysockets/baileys'
import { mensajeGuardado } from '../../lib/events/antidelete.js'
import { stickersEnviados, leerExif } from '../../lib/sticker.js'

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

async function analizar(conn, key, mensaje) {
  const lineas = []
  const bajar = message => downloadMediaMessage({ key, message }, 'buffer', {}, { reuploadRequest: conn.updateMediaMessage })
  if (mensaje.stickerMessage) {
    try {
      const webp = await bajar({ stickerMessage: mensaje.stickerMessage })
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
      await fs.promises.writeFile(archivo, audio)
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=format_name,duration:stream=codec_name,sample_rate,channels,bit_rate', '-of', 'compact', archivo])
      lineas.push(`- _Audio: ${audio.length} bytes_\n\`\`\`${stdout.trim()}\`\`\``)
    } catch (e) {
      lineas.push(`- _Audio: no se pudo bajar o leer (${e.message})_`)
    } finally {
      fs.promises.rm(archivo, { force: true })
    }
  }
  return lineas.join('\n')
}

let handler = async (m, { conn }) => {
  if (!m.quoted) return m.reply('_Responde al mensaje que quieres inspeccionar._ 🔍')
  const guardado = mensajeGuardado(m.quoted.key.id)?.message
  const enviado = stickersEnviados.get(m.quoted.key.id)
  const mensaje = guardado || enviado || m.quoted.message
  const origen = guardado ? 'mensaje original' : enviado ? 'sticker enviado por el bot' : 'copia citada'
  const texto = JSON.stringify(resumir(mensaje), null, 1)
  await m.reply(`- _Origen: ${origen}_ 🔍\n\`\`\`${texto.slice(0, 5000)}\`\`\``)
  const analisis = await analizar(conn, m.quoted.key, mensaje)
  if (analisis) await m.reply(analisis)
}

handler.command = ['inspeccionar', 'inspect']
handler.owner = true

export default handler
