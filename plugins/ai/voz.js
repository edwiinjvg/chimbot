import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { vozGoogle } from '../../lib/helpers/vozGoogle.js'
import {
  apiGemini, risaRegex, ocupadosIA, iaConfigurada, avisoSinIA, mensajeErrorIA, pedidoIA, esOlvidar, olvidar, conversar
} from '../../lib/helpers/ia.js'

const run = promisify(execFile)
const modelosVoz = ['gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
const voz = 'Puck'
const extraVoz = ' Esta respuesta se va a escuchar como nota de voz: máximo 3 o 4 frases, sin emojis ni formato, con las palabras completas (que, porque, para), como si hablaras.'

const conEstilo = (modelo, texto) => /gemini-2\.5/.test(modelo)
  ? `Dilo en español con acento colombiano costeño, relajado: ${texto}`
  : texto

async function hablar(texto) {
  let ultimo
  for (const modelo of modelosVoz) {
    try {
      const res = await fetch(`${apiGemini}/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: conEstilo(modelo, texto) }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } }
        }),
        signal: AbortSignal.timeout(40_000)
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw Object.assign(new Error(json.error?.message || `HTTP ${res.status}`), { status: res.status })
      const audio = json.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData
      if (!audio) throw new Error('sin audio')
      return { datos: Buffer.from(audio.data, 'base64'), mime: audio.mimeType || '' }
    } catch (e) {
      ultimo = e
    }
  }
  throw ultimo
}

async function aNotaDeVoz({ datos, mime }) {
  const id = crypto.randomUUID()
  const entrada = path.join(os.tmpdir(), `${id}.audio`)
  const salida = path.join(os.tmpdir(), `${id}.ogg`)
  await fs.promises.writeFile(entrada, datos)
  const pcm = /L16|pcm/i.test(mime) && !/wav/i.test(mime)
  const rate = mime.match(/rate=(\d+)/)?.[1] || '24000'
  try {
    await run('ffmpeg', [
      '-y', ...(pcm ? ['-f', 's16le', '-ar', rate, '-ac', '1'] : []), '-i', entrada,
      '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida
    ], { timeout: 60_000, windowsHide: true })
    return await fs.promises.readFile(salida)
  } finally {
    fs.promises.rm(entrada, { force: true })
    fs.promises.rm(salida, { force: true })
  }
}

const paraVoz = t => t
  .replace(risaRegex, 'jajaja')
  .replace(/:v\b/gi, '')
  .replace(/[*_~`#]/g, '')
  .replace(/\p{Extended_Pictographic}/gu, '')
  .replace(/[ \t]{2,}/g, ' ')
  .trim()

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!iaConfigurada()) return avisoSinIA(m)

  const { src, pregunta } = pedidoIA(m, text)
  if (!pregunta && !src) {
    await m.reply(`- _Pregúntame algo y te respondo con voz con *${usedPrefix + command} <pregunta>*._\n- _También puedes responder a una imagen para preguntar sobre ella._\n- _Con *${usedPrefix + command} olvidar* olvido todo lo que hemos hablado._`)
    return false
  }
  if (esOlvidar(pregunta)) {
    olvidar(m.sender)
    await m.reply('_Listo, olvidé lo que habíamos hablado._ 🧠')
    return
  }
  if (ocupadosIA.has(m.sender)) {
    await m.reply('_Espera a que termine de responderte._ ⏳')
    return false
  }

  ocupadosIA.add(m.sender)
  await m.espera('🎙️')
  try {
    const respuesta = await conversar(m, src, pregunta, extraVoz)
    const dicho = paraVoz(respuesta)
    let audio = null
    let fallo
    for (const generar of [() => hablar(dicho), async () => ({ datos: await vozGoogle(dicho, 'es'), mime: 'audio/mpeg' })]) {
      try {
        audio = await aNotaDeVoz(await generar())
        break
      } catch (e) {
        fallo = e
      }
    }
    if (audio) {
      await conn.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
      return
    }
    console.error('❌ iavoz:', fallo?.code === 'ENOENT' ? 'ffmpeg no está instalado' : fallo?.message.slice(0, 150))
    await m.reply(respuesta.replace(/\*\*(.+?)\*\*/g, '*$1*'))
  } catch (e) {
    await m.reply(mensajeErrorIA(e))
    return false
  } finally {
    ocupadosIA.delete(m.sender)
  }
}

handler.command = ['iavoz', 'aivoz', 'aivoice', 'iav']

export default handler
