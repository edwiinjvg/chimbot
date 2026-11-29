import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { getBuffer } from '../lib/helpers/http.js'
import { caja } from '../lib/helpers/caja.js'

const run = promisify(execFile)
const maxCaracteres = 500   // caracteres
const tamTrozo = 200 // Google lee como mucho ~200 caracteres por petición
const hz = 24000  // frecuencia del mp3 que da Google (para subir/bajar el tono)

// Cambio de tono sin cambiar la velocidad (factor > 1 = más agudo)
const tono = f => `asetrate=${Math.round(hz * f)},aresample=${hz},atempo=${(1 / f).toFixed(3)}`

// Voces: idioma de Google (acento) + efecto de ffmpeg (opcional).
// Para agregar una, se pone aquí: nombre: { idioma, efecto, desc }
const vocesDisponibles = {
  latino: { idioma: 'es', desc: 'Español latino (la normal)' },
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

// Sin tildes ni mayúsculas, para reconocer "España", "francés", etc.
const limpiar = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Parte el texto en trozos de máx. tamTrozo caracteres sin cortar palabras
function trozos(texto) {
  const partes = []
  let actual = ''
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    if ((actual + ' ' + palabra).trim().length > tamTrozo) {
      if (actual) partes.push(actual)
      actual = palabra.slice(0, tamTrozo)
    } else {
      actual = (actual + ' ' + palabra).trim()
    }
  }
  if (actual) partes.push(actual)
  return partes
}

// Voz de Google Translate (gratis, sin key). Devuelve el mp3.
async function vozGoogle(texto, idioma) {
  const mp3 = []
  for (const parte of trozos(texto)) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${idioma}&q=${encodeURIComponent(parte)}`
    mp3.push(await getBuffer(url))
  }
  return Buffer.concat(mp3)
}

// mp3 -> nota de voz de WhatsApp (ogg/opus), aplicando el efecto si hay (lo hace ffmpeg)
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

// Lista de voces (sale con .tts sin texto)
const listaVoces = p => `${caja(' 🎙️ *「 VOCES 」* 🎙️', Object.entries(vocesDisponibles).map(([n, v]) => ` _${n}_ → ${v.desc}`))}
- _Usa *${p} <texto>* para la voz normal._
- _Usa *${p} <voz> <texto>* para elegir otra._
- _Ejemplo: *${p} robot hola a todos*_`

// Texto a nota de voz: .tts [voz] <texto>, o respondiendo a un mensaje
let handler = async (m, { conn, text, usedPrefix, command }) => {
  // Si la primera palabra es el nombre de una voz, se usa esa voz
  let [primera, ...resto] = (text || '').trim().split(/\s+/)
  let voz = vozPorDefecto
  let texto = (text || '').trim()
  if (primera && vocesDisponibles[limpiar(primera)]) {
    voz = limpiar(primera)
    texto = resto.join(' ')
  }
  if (!texto) texto = (m.quoted?.text || '').trim()

  if (!texto) {
    await m.reply(listaVoces(usedPrefix + command))
    return false
  }
  if (texto.length > maxCaracteres) {
    await m.reply(`_El texto no puede pasar de *${maxCaracteres}* caracteres._`)
    return false
  }

  try {
    await m.react('🎙️')
    const { idioma, efecto } = vocesDisponibles[voz]
    const audio = await aNotaDeVoz(await vozGoogle(texto, idioma), efecto)
    await conn.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
  } catch (e) {
    console.error('❌ tts:', e.code === 'ENOENT' ? 'ffmpeg no está instalado' : e.message)
    await m.react('❌')
    await m.reply(global.messages.error)
    return false
  }
}

handler.help = ['tts <texto>', 'tts <voz> <texto>']
handler.tags = ['herramientas']
handler.command = /^(tts|voz|decir)$/i

export default handler
