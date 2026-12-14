import { normalizeMessageContent } from '@whiskeysockets/baileys'
import { mensajesDe } from '../../lib/events/antidelete.js'
import {
  responder, tonoDelMensaje, ajustarRisa, ocupadosIA,
  iaConfigurada, avisoSinIA, mensajeErrorIA, pedidoIA, esOlvidar, olvidar, conversar
} from '../../lib/helpers/ia.js'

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
  if (['resumen', 'summary', 'quemeperdi'].includes(command)) return queMePerdi(m)

  const { src, pregunta } = pedidoIA(m, text)
  if (!pregunta && !src) {
    await m.reply(`- _Pregúntame lo que quieras con *${usedPrefix + command} <pregunta>*, por ejemplo: *${usedPrefix + command} cuál es la capital de Japón*._\n- _También puedes responder a una imagen para preguntar sobre ella._\n- _Con *${usedPrefix + command} olvidar* borro lo que hemos hablado._\n- _Con *${usedPrefix}iavoz* te respondo con una nota de voz._`)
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

handler.command = ['ia', 'ai', 'gemini', 'chatgpt', 'gpt', 'resumen', 'summary', 'quemeperdi']

export default handler
