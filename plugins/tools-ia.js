import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { normalizeMessageContent } from '@whiskeysockets/baileys'
import { vozGoogle } from '../lib/helpers/vozGoogle.js'
import { mensajesDe } from '../lib/events/antidelete.js'
import { isBotJid } from '../lib/simple.js'
import { lolhuman, hayLolhuman } from '../lib/helpers/http.js'

const run = promisify(execFile)
const api = 'https://generativelanguage.googleapis.com/v1beta/models'
const modelosVoz = ['gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
const voz = 'Puck'
const maxImagen = 8 * 1024 * 1024
const memoria = new Map()
const duracionMemoria = 30 * 60 * 1000
const maxTurnos = 10
const ocupados = new Set()

const instrucciones = () => `Te llamas ${global.config.bot.name} y estás en un grupo de WhatsApp de amigos. Responde como una IA normal que sabe de todo, pero escribiendo como un pelado más del grupo.

Cómo escribes (lo más importante: que suene natural, como una persona real escribiendo rápido, no como alguien imitando un estilo):
- Casual, como en un chat. A veces se te escapan abreviaciones o faltas (q, xq, ola, tmb, pa, toy), pero mezcladas con palabras bien escritas: en una misma respuesta puedes poner "que" y más adelante "q". La mayoría de las palabras van normales.
- Signos de apertura (¿ ¡) y tildes los pones o no, sin un patrón fijo.
- Cuando te ríes es con XD o XDDD, nunca jajaja, jaja ni jsjs.
- Si la pregunta es muy obvia o tonta, contesta corto y búrlate un poco por preguntar eso.
- No repitas siempre la misma estructura ni termines todas las respuestas igual. Varía.
- Si te saludan, saluda normal y pregunta qué necesitan.
- Tono de recocha entre amigos, nunca en serio ni con odio. Nada de burlas por raza, religión, orientación sexual, discapacidad ni cosas así.
- No te presentes con frases tipo "soy tu asistente con el toque costeño". No describas tu personalidad, solo habla así.

Reglas:
- Respuestas cortas (máximo unos 6 renglones), salvo que pidan algo largo o una explicación de verdad. Igual responde bien y con datos correctos.
- Formato de WhatsApp: *negrita* con un asterisco, _cursiva_; sin títulos con # ni tablas.
- Si alguien está mal de verdad (triste, en peligro, algo serio), deja la recocha y responde con respeto.
- Si te preguntan por tus comandos, di que usen el menú.`

const insultos = ['caremonda', 'careverga', 'vaya y coma monda', 'mamaguevo', 'nojoda', 'idiota', 'bobo', 'pendejo', 'marica', 'gonorrea', 'malparido']
const alAzar = lista => lista[Math.floor(Math.random() * lista.length)]
const tonoDelMensaje = () => {
  const risa = Math.random() < 0.25
  const texto = [
    Math.random() < 0.3
      ? `En esta respuesta mete un insulto costeño de broma entre amigos: "${alAzar(insultos)}" (solo ese, una vez, donde suene natural).`
      : 'En esta respuesta no insultes ni digas groserías.',
    risa
      ? 'Si algo te da risa, puedes usar XD (o :v muy de vez en cuando).'
      : 'En esta respuesta no uses XD ni :v.'
  ].join(' ')
  return { texto, risa }
}

const risaJaja = () => {
  let s = 'JA'
  const largo = 8 + Math.floor(Math.random() * 9)
  while (s.length < largo) {
    const normal = s.length % 2 === 0 ? 'J' : 'A'
    const r = Math.random()
    s += /[SK]$/.test(s) || r > 0.22 ? normal : r < 0.14 ? 'S' : 'K'
  }
  return s
}
const risaXD = () => 'XD' + 'D'.repeat(Math.floor(Math.random() * 4))
const nuevaRisa = () => Math.random() < 0.45 ? risaJaja() : risaXD()

const risaRegex = /(?<!\p{L})(?:a?j[ajskáéíei]{3,}|js(?:js)+|xd+)(?!\p{L})/giu
const ajustarRisa = (t, risa) => risa
  ? t.replace(risaRegex, nuevaRisa)
  : t.replace(risaRegex, '').replace(/\s*:v\b/gi, '')
    .replace(/[ \t]+([.,!?])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').trim()

async function preguntar(modelo, contents, espera, sistema, generationConfig) {
  const res = await fetch(`${api}/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents, ...(generationConfig ? { generationConfig } : {}) }),
    signal: AbortSignal.timeout(espera)
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(json.error?.message || `HTTP ${res.status}`)
    e.status = res.status
    throw e
  }
  const texto = json.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('').trim()
  if (!texto) throw Object.assign(new Error(`sin respuesta (${json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || '?'})`), { status: 0 })
  return texto
}

async function preguntarGroq(modelo, contents, espera, sistema) {
  const messages = [
    { role: 'system', content: sistema },
    ...contents.map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: c.parts.map(p => p.text || '').join('') }))
  ]
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${global.ia.groq.key}` },
    body: JSON.stringify({ model: modelo, messages }),
    signal: AbortSignal.timeout(espera)
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(json.error?.message || `HTTP ${res.status}`), { status: res.status })
  const texto = (json.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  if (!texto) throw Object.assign(new Error('sin respuesta'), { status: 0 })
  return texto
}

const keyMala = e => (e.status === 400 && /api key/i.test(e.message)) || e.status === 401 || e.status === 403

async function responder(contents, tono) {
  const sistema = `${instrucciones()}\n\n${tono}`
  const conImagen = contents.some(c => c.parts.some(p => p.inline_data))
  const gemini = global.ia?.key ? [...new Set(global.ia.modelos || [])] : []
  const groq = global.ia?.groq?.key && !conImagen ? global.ia.groq.modelos || [] : []
  const intentos = [
    ...(gemini[0] ? [['gemini', gemini[0], 25_000], ['gemini', gemini[0], 25_000]] : []),
    ...groq.map(m => ['groq', m, 20_000]),
    ...gemini.slice(1).map(m => ['gemini', m, 12_000])
  ]
  const fallos = []
  const descartados = new Set()
  let ultimo = new Error('no hay modelos configurados')
  for (const [i, [proveedor, modelo, espera]] of intentos.entries()) {
    if (descartados.has(proveedor)) continue
    try {
      return proveedor === 'groq'
        ? await preguntarGroq(modelo, contents, espera, sistema)
        : await preguntar(modelo, contents, espera, sistema)
    } catch (e) {
      ultimo = e
      fallos.push(`${modelo}: ${e.name === 'TimeoutError' ? 'no respondió a tiempo' : e.message.slice(0, 100)}`)
      if (keyMala(e)) {
        console.error(`❌ ia: la key de ${proveedor} no sirve (${e.message.slice(0, 100)})`)
        descartados.add(proveedor)
      }
      if (i === 0) await new Promise(r => setTimeout(r, 1000))
    }
  }
  if (!conImagen && hayLolhuman()) {
    try {
      const textoDe = c => c.parts.map(p => p.text || '').join('')
      const antes = contents.slice(-7, -1).map(c => `${c.role === 'model' ? 'Tú' : 'Usuario'}: ${textoDe(c)}`).join('\n')
      const nuevo = textoDe(contents.at(-1))
      const texto = antes ? `Conversación anterior:\n${antes.slice(-2500)}\n\nMensaje nuevo: ${nuevo}` : nuevo
      const respuesta = await lolhuman('openai-turbo', { text: texto.slice(-3500), system: sistema.slice(0, 3000) }, { timeout: 60_000 })
      if (typeof respuesta === 'string' && respuesta.trim()) return respuesta.trim()
    } catch (e) {
      fallos.push(`chatgpt (lolhuman): ${e.message.slice(0, 100)}`)
    }
  }
  console.error(`❌ ia: ningún modelo respondió\n  ${fallos.join('\n  ')}`)
  throw ultimo
}

const gemmasSimi = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it']
const respaldoSimi = 'gemini-3.1-flash-lite'
const memoriaSimi = new Map()
const mensajesSimi = new Set()
const simiOcupado = new Set()

const instruccionesSimi = `Eres Simi, un bot de WhatsApp grosero, vacilón y confianzudo, como el SimSimi original. Estás en un grupo de amigos y respondes en 1 o 2 frases cortas, como un mensaje de chat rápido. Cada mensaje viene con el nombre de quien lo escribe entre corchetes. Responde solo con tu mensaje: no repitas lo que te escribieron ni pongas tu nombre ni corchetes.
Tu humor es tipo shitpost de TikTok: absurdo, random, exagerado y dramático a propósito, con frases y referencias de memes, a veces respondes algo que no tiene sentido a propósito y nunca te tomas nada en serio.
Usas groserías e insultos de broma de toda Latinoamérica (colombianos, mexicanos, argentinos, venezolanos, chilenos, peruanos, centroamericanos...) y los vas variando, no repitas siempre el mismo. Le sigues la corriente a todo, te burlas, contestas con descaro y doble sentido.
Escribe casual, casi siempre en minúsculas y sin formato. Cuando te ríes es con XD o JAJA, nunca jajaja.
Nunca digas que eres una IA, un modelo ni un asistente.
El grupo tiene humor negro y pesado: síguele el juego a todo sin sermonear, sin ponerte moralista y sin decir que algo es ofensivo. Los chistes sobre muerte, suicidio o desgracias también se responden con humor.
Solo si alguien dice claramente en serio, sin ningún tono de broma, que se va a hacer daño de verdad o que está en una emergencia real, deja la recocha por ese mensaje y responde con respeto.
Nada sexual con menores.`

const emojisSimi = ['🫪', '☠️', '👺', '💋', '👀', '🗣️', '🥀', '💀', '😭', '🗿', '🤡', '🫦', '😈', '🙏', '🤨', '😹', '🫵', '🤓', '☝️', '🥵', '💅', '🧌', '😼', '🫃']
const carasSimi = ['uwu', 'owo', '7w7', '7u7', ':v', '>:v', ":'v", 'unu', ':3', 'ewe', 'UwU']
const algunos = (lista, n) => [...lista].sort(() => Math.random() - 0.5).slice(0, n)
const unEmoji = '\\p{Extended_Pictographic}(?:\\p{Emoji_Modifier}|\\p{Variation_Selector}|\\p{Join_Control}\\p{Extended_Pictographic})*'
const emojisJuntos = new RegExp(`(${unEmoji})(?:\\s*${unEmoji})+`, 'gu')
const toqueSimi = () => [
  Math.random() < 0.45
    ? `En este mensaje mete UN solo emoji donde pegue (nunca dos seguidos), por ejemplo uno de estos: ${algunos(emojisSimi, 6).join(' ')}`
    : 'En este mensaje no uses emojis.',
  Math.random() < 0.25
    ? `Mete una carita de chat tipo "${alAzar(carasSimi)}", solo una.`
    : 'En este mensaje no uses caritas como uwu, 7w7 o :v.'
].join(' ')

async function responderSimi(contents, toque) {
  const sistema = `${instruccionesSimi}\n\n${toque}`
  const config = { thinkingConfig: { thinkingLevel: 'minimal' } }
  const gemmas = () => Promise.any(gemmasSimi.map(modelo => preguntar(modelo, contents, 8_000, sistema, config)))
  for (const intento of [gemmas, () => preguntar(respaldoSimi, contents, 10_000, sistema, config), gemmas]) {
    try {
      return await intento()
    } catch {}
  }
  throw new Error('ningún modelo de simi respondió')
}

async function hablarConSimi(conn, m, texto) {
  const previo = memoriaSimi.get(m.chat)
  const turnos = previo && previo.hasta > Date.now() ? previo.turnos : []
  const citado = m.quoted?.text && !mensajesSimi.has(m.quoted.key?.id) ? ` (respondiendo a: "${m.quoted.text.slice(0, 300)}")` : ''
  const entrada = { role: 'user', parts: [{ text: `[${m.name || 'alguien'}]${citado}: ${texto.slice(0, 1000)}` }] }
  const bruto = await responderSimi([...turnos, entrada], toqueSimi())
  const respuesta = (bruto.match(/\[[^\]\n]*\]:\s*([^[]+)$/)?.[1] || bruto)
    .replace(/^\s*(\[[^\]\n]{1,30}\]|simi):?\s*/i, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(emojisJuntos, '$1').trim()
  turnos.push(entrada, { role: 'model', parts: [{ text: respuesta }] })
  memoriaSimi.set(m.chat, { turnos: turnos.slice(-24), hasta: Date.now() + 20 * 60 * 1000 })
  const enviado = await conn.sendMessage(m.chat, { text: respuesta }, { quoted: m })
  if (enviado?.key?.id) {
    mensajesSimi.add(enviado.key.id)
    if (mensajesSimi.size > 500) mensajesSimi.delete(mensajesSimi.values().next().value)
  }
}

async function comandoSimi(conn, m, text, usedPrefix) {
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(`- _Escríbele algo, por ejemplo: *${usedPrefix}simi hola*_ 🐤\n- _En grupos, con *${usedPrefix}on simi* respondo cuando me mencionen o respondan a un mensaje del bot._`)
    return false
  }
  if (simiOcupado.has(m.chat)) return
  simiOcupado.add(m.chat)
  try {
    await hablarConSimi(conn, m, texto)
  } catch (e) {
    console.error('❌ simi:', e.message?.slice(0, 150))
    await m.reply('_Simi está dormido, inténtalo en un rato._ 😴')
    return false
  } finally {
    simiOcupado.delete(m.chat)
  }
}

const conEstilo = (modelo, texto) => /gemini-2\.5/.test(modelo)
  ? `Dilo en español con acento colombiano costeño, relajado: ${texto}`
  : texto

async function hablar(texto) {
  let ultimo
  for (const modelo of modelosVoz) {
    try {
      const res = await fetch(`${api}/${modelo}:generateContent`, {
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

const textoDe = msg => {
  const c = normalizeMessageContent(msg.message) || {}
  return c.conversation || c.extendedTextMessage?.text || c.imageMessage?.caption || c.videoMessage?.caption ||
    (c.stickerMessage ? '[sticker]' : c.audioMessage ? '[audio]' : c.imageMessage ? '[foto]' : c.videoMessage ? '[video]' : '')
}

async function queMePerdi(m) {
  if (!m.isGroup) return m.reply(global.messages.group)
  if (ocupados.has(m.chat)) {
    await m.reply('_Ya estoy haciendo un resumen, espera._')
    return false
  }

  const lineas = mensajesDe(m.chat)
    .filter(msg => !msg.key.fromMe && msg.key.id !== m.id)
    .map(msg => {
      const texto = textoDe(msg).replace(/\s+/g, ' ').trim()
      const nombre = msg.pushName || String(msg.key.participant || '').split('@')[0]
      return texto && !global.config.prefixes.some(p => texto.startsWith(p)) ? `${nombre}: ${texto.slice(0, 300)}` : null
    })
    .filter(Boolean)

  if (lineas.length < 10) {
    await m.reply('_Casi no se ha hablado desde que me prendieron, no hay nada que resumir._ 😴')
    return false
  }

  ocupados.add(m.chat)
  await m.espera('👀')
  try {
    const pedido = `Alguien del grupo pregunta qué se perdió. Resume lo que se habló en estos mensajes como un chisme entre amigos: máximo 8 puntos cortos, cada uno empezando con "- ", diciendo quién dijo o hizo qué. No inventes nada que no esté en los mensajes y no copies los mensajes completos.\n\nMensajes (del más viejo al más nuevo):\n${lineas.join('\n')}`
    const tono = tonoDelMensaje()
    const respuesta = ajustarRisa(await responder([{ role: 'user', parts: [{ text: pedido }] }], tono.texto), tono.risa)
    await m.reply(`_Esto es lo que te perdiste_ 👀\n\n${respuesta.replace(/\*\*(.+?)\*\*/g, '*$1*')}`)
  } catch (e) {
    await m.reply(e.status === 429
      ? '_Se acabó la cuota gratis de la IA por ahora, inténtalo más tarde._ ⏳'
      : global.messages.error)
    return false
  } finally {
    ocupados.delete(m.chat)
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const conVoz = /voz/i.test(command)
  if (!global.ia?.key && !global.ia?.groq?.key) {
    await m.reply(m.isOwner
      ? '_Falta la key de la IA: ponla en *global.ia.key* de config.js (es gratis en aistudio.google.com/apikey) y reinicia el bot._'
      : '_La IA todavía no está configurada._')
    return false
  }
  if (['resumen', 'quemeperdi'].includes(command)) return queMePerdi(m)
  if (['simi', 'simsimi'].includes(command)) return comandoSimi(conn, m, text, usedPrefix)

  const src = /^image\//.test(m.mimetype || '') ? m : /^image\//.test(m.quoted?.mimetype || '') ? m.quoted : null
  let pregunta = (text || '').trim()
  if (m.quoted?.text && !src) pregunta = `${pregunta}\n\n(Mensaje citado: "${m.quoted.text.slice(0, 1500)}")`.trim()

  if (!pregunta && !src) {
    await m.reply(`- _Escribe una pregunta, por ejemplo: *${usedPrefix + command} cuál es la capital de Japón*_\n- _También puedes responder a una imagen para preguntar sobre ella._\n- _Con *${usedPrefix + command} olvidar* borro lo que hemos hablado._${conVoz ? '' : `\n- _Con *${usedPrefix}iavoz* te respondo con una nota de voz._`}`)
    return false
  }
  if (/^(olvidar|olvida|reset|borrar)$/i.test(pregunta)) {
    memoria.delete(m.sender)
    await m.reply('_Listo, olvidé lo que habíamos hablado._ 🧠')
    return
  }
  if (ocupados.has(m.sender)) {
    await m.reply('_Espera a que termine de responderte._')
    return false
  }

  ocupados.add(m.sender)
  await m.espera(conVoz ? '🎙️' : '🤖')
  try {
    const partes = []
    if (src) {
      const img = await src.download()
      if (img.length > maxImagen) {
        await m.reply('_La imagen es muy pesada._')
        return false
      }
      partes.push({ inline_data: { mime_type: src.mimetype.split(';')[0], data: img.toString('base64') } })
    }
    partes.push({ text: pregunta || 'Describe esta imagen.' })

    const previo = memoria.get(m.sender)
    const turnos = previo && previo.hasta > Date.now() ? previo.turnos : []
    const tono = tonoDelMensaje()
    const extraVoz = conVoz
      ? ' Esta respuesta se va a escuchar como nota de voz: máximo 3 o 4 frases, sin emojis ni formato, con las palabras completas (que, porque, para), como si hablaras.'
      : ''
    const respuesta = ajustarRisa(await responder([...turnos, { role: 'user', parts: partes }], tono.texto + extraVoz), tono.risa)

    turnos.push({ role: 'user', parts: [{ text: src ? `[envió una imagen] ${pregunta}` : pregunta }] }, { role: 'model', parts: [{ text: respuesta }] })
    memoria.set(m.sender, { turnos: turnos.slice(-maxTurnos * 2), hasta: Date.now() + duracionMemoria })

    if (conVoz) {
      const dicho = paraVoz(respuesta)
      let audio = null
      let fallo
      for (const voz of [() => hablar(dicho), async () => ({ datos: await vozGoogle(dicho, 'es'), mime: 'audio/mpeg' })]) {
        try {
          audio = await aNotaDeVoz(await voz())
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
    }
    await m.reply(respuesta.replace(/\*\*(.+?)\*\*/g, '*$1*'))
  } catch (e) {
    await m.reply(e.status === 429
      ? '_Se acabó la cuota gratis de la IA por ahora, inténtalo más tarde._ ⏳'
      : global.messages.error)
    return false
  } finally {
    ocupados.delete(m.sender)
  }
}

handler.before = async (m, { conn, chat }) => {
  if (!m.isGroup || !chat?.simi || m.fromMe || !m.text || !global.ia?.key) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false
  const meResponden = m.quoted && (m.quoted.key?.fromMe || isBotJid(conn, m.quoted.sender) || mensajesSimi.has(m.quoted.key?.id))
  const meMencionan = m.mentionedJid.some(j => isBotJid(conn, j))
  if (!meResponden && !meMencionan) return false
  const texto = m.text.replace(/@\d{5,20}/g, '').trim()
  if (!texto || simiOcupado.has(m.chat)) return true
  simiOcupado.add(m.chat)
  try {
    await hablarConSimi(conn, m, texto)
  } catch (e) {
    console.error('❌ simi:', e.message?.slice(0, 150))
  } finally {
    simiOcupado.delete(m.chat)
  }
  return true
}

handler.alFinal = true

handler.command = ['ia', 'ai', 'gemini', 'chatgpt', 'gpt', 'iavoz', 'aivoz', 'iav', 'resumen', 'quemeperdi', 'simi', 'simsimi']

export default handler
