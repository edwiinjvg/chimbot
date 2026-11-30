import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const run = promisify(execFile)
const maxMb = 100

// Video, nota de voz, audio o documento de audio/video (el mensaje mismo o al que se responde)
const esConvertible = x => x && (
  ['videoMessage', 'audioMessage'].includes(x.mtype) ||
  (x.mtype === 'documentMessage' && /^(audio|video)\//.test(x.mimetype || ''))
)

let handler = async (m, { conn }) => {
  const q = esConvertible(m.quoted) ? m.quoted : esConvertible(m) ? m : null
  if (!q) {
    await m.reply('_Responde a un video, audio o nota de voz para convertirlo en mp3._')
    return false
  }

  await m.espera()
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'tomp3-'))
  try {
    const archivo = await q.download()
    if (archivo.length > maxMb * 1024 * 1024) {
      await m.reply(`_El archivo pesa más de *${maxMb} MB*._`)
      return false
    }

    const entrada = path.join(dir, 'entrada')
    const salida = path.join(dir, 'audio.mp3')
    await fs.promises.writeFile(entrada, archivo)
    await run('ffmpeg', ['-y', '-i', entrada, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', salida], { timeout: 3 * 60_000, windowsHide: true })

    await conn.sendMessage(m.chat, { audio: await fs.promises.readFile(salida), mimetype: 'audio/mpeg', fileName: 'audio.mp3', ptt: false }, { quoted: m })
  } catch (e) {
    // Un video sin sonido no tiene nada que convertir
    if (/does not contain any stream|matches no streams|Output file is empty/i.test(e.stderr || e.message)) {
      await m.reply('_Ese video no tiene sonido._')
    } else {
      console.error('❌ tomp3:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e.message)
      await m.reply(global.messages.error)
    }
    return false
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

handler.command = ['tomp3', 'toaudio', 'mp3']
handler.registered = true

export default handler
