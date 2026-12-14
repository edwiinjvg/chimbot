import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { vozGoogle } from '../../lib/helpers/vozGoogle.js'

const run = promisify(execFile)
const maxCaracteres = 500

async function aNotaDeVoz(mp3) {
  const id = crypto.randomUUID()
  const entrada = path.join(os.tmpdir(), `${id}.mp3`)
  const salida = path.join(os.tmpdir(), `${id}.ogg`)
  await fs.promises.writeFile(entrada, mp3)
  try {
    await run('ffmpeg', ['-y', '-i', entrada, '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida], { timeout: 60_000, windowsHide: true })
    return await fs.promises.readFile(salida)
  } finally {
    fs.promises.rm(entrada, { force: true })
    fs.promises.rm(salida, { force: true })
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const texto = (text || '').trim() || (m.quoted?.text || '').trim()
  if (!texto) {
    await m.reply(`_Escribe *${usedPrefix + command} <texto>* o responde a un mensaje con *${usedPrefix + command}*._ 🎙️`)
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede pasar de *${maxCaracteres}* caracteres._`)
    return false
  }

  await m.espera('🎙️')
  try {
    const audio = await aNotaDeVoz(await vozGoogle(texto, 'es'))
    await conn.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
  } catch (e) {
    console.error('❌ tts:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(tts|say|voz|decir)$/i

export default handler
