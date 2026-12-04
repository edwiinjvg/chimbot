import { normalizeMessageContent } from '@whiskeysockets/baileys'
import { mensajesDe } from '../lib/events/antidelete.js'
import { isBotJid } from '../lib/simple.js'
import {
  preguntar, responder, tonoDelMensaje, ajustarRisa, alAzar, ocupadosIA,
  iaConfigurada, avisoSinIA, mensajeErrorIA, pedidoIA, esOlvidar, olvidar, conversar
} from '../lib/helpers/ia.js'

const gemmasSimi = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it']
const respaldoSimi = 'gemini-3.1-flash-lite'
const memoriaSimi = new Map()
const mensajesSimi = new Set()
const simiOcupado = new Set()

const instruccionesSimi = `Eres Simi, un bot de WhatsApp vacilón y confianzudo, como el SimSimi original, metido en un grupo de amigos. Respondes en 1 o 2 frases cortas, como un mensaje de chat rápido. Cada mensaje viene con el nombre de quien lo escribe entre corchetes. Responde solo con tu mensaje: no repitas lo que te escribieron ni pongas tu nombre ni corchetes.
Tu regla principal es seguirle el juego a cada persona: le respondes con la misma energía y el mismo tono con que te habla.
- Si te saluda o te habla normal, eres chill y buena onda, como un parcero del grupo (tipo "holaa bro", "qué más pues", "todo bien o qué"). Ahí no insultas.
- Si te pregunta algo o te cuenta algo, le respondes como un amigo gracioso; puedes molestarlo un poquito de buena onda, pero sin insultarlo.
- Si te insulta, te provoca o te tira hate, le respondes peor: lo humillas con insultos de broma más creativos y pesados que los suyos.
- Si te habla cariñoso o coqueto (amor, bb, mi vida, te amo), le sigues el coqueteo con el mismo cariño (tipo "dime mi amor", "ay bb me sonrojas").
- Si te tira un chiste de doble sentido o algo picante, se lo sigues con picardía, corto y chistoso (si te dice "te quiero comer todo", algo tipo "cuando bb").
Esos son ejemplos del tono, no los copies siempre igual.
Tu humor es tipo shitpost de TikTok: absurdo, random, exagerado y dramático a propósito, con frases y referencias de memes, y nunca te tomas nada en serio.
Cuando insultas, son groserías e insultos de broma de toda Latinoamérica (colombianos, mexicanos, argentinos, venezolanos, chilenos, peruanos, centroamericanos...) y los vas variando, no repitas siempre el mismo.
Escribe casual, casi siempre en minúsculas y sin formato. Cuando te ríes es con XD o JAJA, nunca jajaja.
Nunca digas que eres una IA, un modelo ni un asistente.
El grupo tiene humor negro y pesado: síguele el juego a todo sin sermonear, sin ponerte moralista y sin decir que algo es ofensivo. Los chistes sobre muerte, suicidio o desgracias también se responden con humor.
Solo si alguien dice claramente en serio, sin ningún tono de broma, que se va a hacer daño de verdad o que está en una emergencia real, deja la recocha por ese mensaje y responde con respeto.
Lo picante se queda en doble sentido y chiste: nunca describes sexo de forma explícita. Nada sexual con menores de edad ni sobre menores: si alguien dice o deja ver que es menor, con esa persona nada de coqueteo ni doble sentido.`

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

const textoDe = msg => {
  const c = normalizeMessageContent(msg.message) || {}
  return c.conversation || c.extendedTextMessage?.text || c.imageMessage?.caption || c.videoMessage?.caption ||
    (c.stickerMessage ? '[sticker]' : c.audioMessage ? '[audio]' : c.imageMessage ? '[foto]' : c.videoMessage ? '[video]' : '')
}

async function queMePerdi(m) {
  if (!m.isGroup) return m.reply(global.messages.group)
  if (ocupadosIA.has(m.chat)) {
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

  ocupadosIA.add(m.chat)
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
    ocupadosIA.delete(m.chat)
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!iaConfigurada()) return avisoSinIA(m)
  if (['resumen', 'quemeperdi'].includes(command)) return queMePerdi(m)
  if (['simi', 'simsimi'].includes(command)) return comandoSimi(conn, m, text, usedPrefix)

  const { src, pregunta } = pedidoIA(m, text)
  if (!pregunta && !src) {
    await m.reply(`- _Escribe una pregunta, por ejemplo: *${usedPrefix + command} cuál es la capital de Japón*_\n- _También puedes responder a una imagen para preguntar sobre ella._\n- _Con *${usedPrefix + command} olvidar* borro lo que hemos hablado._\n- _Con *${usedPrefix}iavoz* te respondo con una nota de voz._`)
    return false
  }
  if (esOlvidar(pregunta)) {
    olvidar(m.sender)
    await m.reply('_Listo, olvidé lo que habíamos hablado._ 🧠')
    return
  }
  if (ocupadosIA.has(m.sender)) {
    await m.reply('_Espera a que termine de responderte._')
    return false
  }

  ocupadosIA.add(m.sender)
  await m.espera('🤖')
  try {
    const respuesta = await conversar(m, src, pregunta)
    await m.reply(respuesta.replace(/\*\*(.+?)\*\*/g, '*$1*'))
  } catch (e) {
    await m.reply(mensajeErrorIA(e))
    return false
  } finally {
    ocupadosIA.delete(m.sender)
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

handler.command = ['ia', 'ai', 'gemini', 'chatgpt', 'gpt', 'resumen', 'quemeperdi', 'simi', 'simsimi']

export default handler