import { normalizeMessageContent, generateMessageIDV2 } from '@whiskeysockets/baileys'
import { mensajeGuardado } from '../../lib/events/antidelete.js'
import { enviarStickerConSonido } from '../../lib/sticker.js'

const conDescripcion = ['imageMessage', 'videoMessage', 'documentMessage']

async function reenviarEtiquetando(conn, m, texto, mentions) {
  const guardado = mensajeGuardado(m.quoted.key.id)?.message
  const mensaje = guardado ? normalizeMessageContent(guardado) : m.quoted.message
  const tipo = guardado ? Object.keys(mensaje || {}).find(k => k === 'conversation' || (k.endsWith('Message') && k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo')) : m.quoted.mtype
  if (!tipo) throw new Error('mensaje sin contenido')
  if (tipo === 'conversation' || tipo === 'extendedTextMessage') {
    return conn.sendMessage(m.chat, { text: texto || mensaje.conversation || mensaje.extendedTextMessage?.text || m.quoted.text, mentions })
  }
  const contenido = { ...mensaje[tipo], contextInfo: { mentionedJid: mentions } }
  if (texto && conDescripcion.includes(tipo)) contenido.caption = texto
  if (tipo === 'stickerMessage' && mensaje.stickerAudio) return enviarStickerConSonido(conn, m.chat, contenido, mensaje.stickerAudio)
  return conn.relayMessage(m.chat, { [tipo]: contenido }, { messageId: generateMessageIDV2(conn.user?.id) })
}

let handler = async (m, { conn, text, usedPrefix, command, participants }) => {
  if (m.quoted) {
    try {
      return await reenviarEtiquetando(conn, m, text, participants.map(p => p.id))
    } catch (e) {
      console.error(e)
      return m.reply('_No pude reenviar ese mensaje etiquetando a todos._')
    }
  }
  if (!text) return m.reply(`_Etiqueta a todos con *${usedPrefix + command} <mensaje>* o respondiendo a un mensaje._ 📢`)
  try {
    return await conn.sendMessage(
      m.chat,
      { text, mentions: participants.map(p => p.id) },
      { quoted: m }
    )
  } catch (e) {
    console.error(e)
    return m.reply('_Ocurrió un error al intentar etiquetar a todos los miembros._')
  }
}

handler.command = ['hidetag', 'ht', 'tag', 'etiquetar', 'tagall', 'all', 'todos']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
