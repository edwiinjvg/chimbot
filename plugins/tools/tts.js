import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { vozGoogle } from '../../lib/helpers/vozGoogle.js'
import { efectos, alias as aliasEfectos } from './audioeffects.js'

const run = promisify(execFile)
const maxCaracteres = 500
const hz = 24000

const tono = f => `asetrate=${Math.round(hz * f)},aresample=${hz},atempo=${(1 / f).toFixed(3)}`

const vocesDisponibles = {
  latino: { idioma: 'es', desc: 'Español latino' },
  espana: { idioma: 'es-ES', desc: 'Español de España' },
  gringo: { idioma: 'en', desc: 'Acento gringo' },
  brasil: { idioma: 'pt', desc: 'Acento brasileño' },
  frances: { idioma: 'fr', desc: 'Acento francés' },
  italiano: { idioma: 'it', desc: 'Acento italiano' },
  japones: { idioma: 'ja', desc: 'Acento japonés' },
  aleman: { idioma: 'de', desc: 'Acento alemán' },
  ardilla: { idioma: 'es', efecto: tono(1.45), desc: 'Voz aguda' },
  demonio: { idioma: 'es', efecto: tono(0.68), desc: 'Voz grave' },
  robot: { idioma: 'es', efecto: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75", desc: 'Voz de robot' },
  eco: { idioma: 'es', efecto: 'aecho=0.8:0.88:120:0.45', desc: 'Con eco' },
  rapido: { idioma: 'es', efecto: 'atempo=1.6', desc: 'Habla rápido' },
  lento: { idioma: 'es', efecto: 'atempo=0.7', desc: 'Habla lento' }
}
const vozPorDefecto = 'latino'

const limpiar = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

async function aNotaDeVoz(mp3, efecto) {
  const id = crypto.randomUUID()
  const entrada = path.join(os.tmpdir(), `${id}.mp3`)
  const salida = path.join(os.tmpdir(), `${id}.ogg`)
  await fs.promises.writeFile(entrada, mp3)
  try {
    await run('ffmpeg', [
      '-y', '-i', entrada, '-vn',
      ...(efecto ? ['-af', efecto] : []),
      '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida
    ], { timeout: 60_000, windowsHide: true })
    return await fs.promises.readFile(salida)
  } finally {
    fs.promises.rm(entrada, { force: true })
    fs.promises.rm(salida, { force: true })
  }
}

const comoUsar = p => `- _Escribe *${p} <texto>* para usar la voz normal._
- _Escribe *${p} <voz> <texto>* para elegir otra._
- _Escribe *${p} <efecto> <texto>* para ponerle un efecto, como *${p} deep hola*._
- _Ejemplo: *${p} robot hola a todos*_`

let handler = async (m, { conn, text, usedPrefix, command }) => {
  let [primera, ...resto] = (text || '').trim().split(/\s+/)
  let voz = vozPorDefecto
  let texto = (text || '').trim()
  let extra = null
  const nombre = primera ? limpiar(primera) : ''
  if (vocesDisponibles[nombre]) {
    voz = nombre
    texto = resto.join(' ')
  } else if (efectos[aliasEfectos[nombre] || nombre]) {
    extra = efectos[aliasEfectos[nombre] || nombre]
    texto = resto.join(' ')
  }
  if (!texto) texto = (m.quoted?.text || '').trim()

  if (!texto) {
    await m.reply(comoUsar(usedPrefix + command))
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede pasar de *${maxCaracteres}* caracteres._`)
    return false
  }

  await m.espera('🎙️')
  try {
    const { idioma, efecto } = vocesDisponibles[voz]
    const audio = await aNotaDeVoz(await vozGoogle(texto, idioma), [efecto, extra].filter(Boolean).join(','))
    await conn.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
  } catch (e) {
    console.error('❌ tts:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = /^(tts|voz|decir)$/i
handler.voces = Object.keys(vocesDisponibles)

export default handler
