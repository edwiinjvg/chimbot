import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { preciosMonedas } from '../../lib/economy.js'

const run = promisify(execFile)
const maxMb = 30
const tono = (factor, tempo = 1) => `aresample=44100,asetrate=44100*${factor},aresample=44100,atempo=${tempo}`

const efectos = {
  bass: 'equalizer=f=94:width_type=o:width=2:g=22,alimiter=limit=0.95',
  blown: 'acrusher=.1:1:64:0:log',
  deep: tono(0.75, 1 / 0.75),
  earrape: 'volume=12',
  fast: 'atempo=1.6',
  fat: tono(0.5, 1.6),
  nightcore: tono(1.25, 1.06),
  reverse: 'areverse',
  robot: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
  slow: 'atempo=0.7',
  squirrel: tono(1.6, 0.8),
  echo: 'aecho=0.8:0.9:1000:0.3',
  chorus: 'chorus=0.5:0.9:50|60|40:0.4|0.32|0.3:0.25|0.4|0.3:2|2.3|1.3',
  flanger: 'flanger',
  vibrato: 'vibrato=f=5:d=0.5',
  tremolo: 'tremolo=f=3:d=0.9',
  phaser: 'aphaser=in_gain=0.4',
  distortion: 'volume=20,alimiter=limit=0.6,volume=1.5',
  underwater: 'lowpass=f=300,highpass=f=50,volume=2',
  telephone: 'highpass=f=300,lowpass=f=3000',
  radio: 'equalizer=f=3000:width_type=o:width=2:g=15,highpass=f=300,alimiter=limit=0.95',
  cave: 'aecho=0.8:0.88:60|120|180:0.4|0.3|0.2',
  whisper: 'volume=0.3,highpass=f=1000',
  demon: `${tono(0.55, 1.3)},volume=2`
}

const alias = { tupai: 'squirrel', chipmunk: 'squirrel' }

const esAudio = x => x && (
  ['videoMessage', 'audioMessage'].includes(x.mtype) ||
  (x.mtype === 'documentMessage' && /^(audio|video)\//.test(x.mimetype || ''))
)

let handler = async (m, { conn, usedPrefix, command }) => {
  const efecto = alias[command] || command
  const q = esAudio(m.quoted) ? m.quoted : esAudio(m) ? m : null
  if (!q) {
    await m.reply(`_Responde a un audio, nota de voz o video con *${usedPrefix + command}* para ponerle el efecto._ 🎧`)
    return false
  }

  await m.espera()
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'efecto-'))
  try {
    const archivo = await q.download()
    if (archivo.length > maxMb * 1024 * 1024) {
      await m.reply(`_El audio no puede pesar más de *${maxMb} MB*._ 📦`)
      return false
    }

    const entrada = path.join(dir, 'entrada')
    const salida = path.join(dir, 'audio.ogg')
    await fs.promises.writeFile(entrada, archivo)
    await run('ffmpeg', ['-y', '-i', entrada, '-vn', '-af', efectos[efecto], '-c:a', 'libopus', '-b:a', '64k', '-ac', '1', '-ar', '48000', salida], { timeout: 3 * 60_000, windowsHide: true })

    await conn.sendMessage(m.chat, { audio: await fs.promises.readFile(salida), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
  } catch (e) {
    if (/does not contain any stream|matches no streams|Output file is empty/i.test(e.stderr || e.message)) {
      await m.reply('_Eso no tiene sonido._ 🎧')
    } else {
      console.error(`❌ ${efecto}:`, e.code === 'ENOENT' ? 'ffmpeg no está instalado' : (e.stderr || e.message).slice(-300))
      await m.reply(global.messages.error)
    }
    return false
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

handler.efectos = Object.keys(efectos)
handler.command = [...Object.keys(efectos), ...Object.keys(alias)]
handler.coins = m => esAudio(m.quoted) || esAudio(m) ? preciosMonedas.audio : 0

export default handler
