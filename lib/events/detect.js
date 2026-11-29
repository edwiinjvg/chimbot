import { proto } from '@whiskeysockets/baileys'
import { initChat } from '../database.js'
import { jidFromEvent, jidNumber, normalizeJid } from '../helpers/jid.js'

const tag = jid => `@${jidNumber(jid)}`
const authorOf = update => jidFromEvent(update.authorPn || update.author)

// Estilo del bot: cursiva, emoji al final y "- " cuando son dos líneas o más
const mensaje = lineas => {
  const l = lineas.filter(Boolean)
  return l.length > 1 ? l.map(x => `- ${x}`).join('\n') : l[0]
}
const porQuien = (author, verbo = 'Lo hizo') => author ? `_${verbo} *${tag(author)}*._ 🛠️` : null

export async function detectParticipants(sock, update) {
  try {
    const jid = normalizeJid(update.id)
    if (!jid) return

    const chat = initChat(jid)
    if (!chat.detect) return

    const { action } = update
    if (!['promote', 'demote', 'remove'].includes(action)) return

    const author = authorOf(update)
    if (!author) return

    for (const p of update.participants || []) {
      const target = jidFromEvent(p)
      if (!target) continue
      if (action === 'remove' && author === target) continue

      const text = action === 'promote'
        ? mensaje([`_*${tag(target)}* ahora es admin._ 🟢`, porQuien(author)])
        : action === 'demote'
          ? mensaje([`_*${tag(target)}* ya no es admin._ 🔴`, porQuien(author)])
          : mensaje([`_*${tag(target)}* fue expulsado del grupo._ 🚫`, porQuien(author, 'Lo expulsó')])

      await sock.sendMessage(jid, { text, mentions: [target, author] })
    }
  } catch (err) {
    console.error('❌ Error en detectParticipants:', err)
  }
}

export async function detectGroup(sock, update) {
  try {
    const jid = normalizeJid(update.id)
    if (!jid?.endsWith('@g.us')) return

    const chat = initChat(jid)
    if (!chat.detect) return

    const author = authorOf(update)
    const mentions = author ? [author] : []

    if (update.subject !== undefined) {
      await sock.sendMessage(jid, {
        text: mensaje([`_El nombre del grupo ahora es *${update.subject}*._ ✏️`, porQuien(author, 'Lo cambió')]),
        mentions
      })
    }

    if ('desc' in update) {
      // Cada línea de la descripción en cursiva (WhatsApp no la aplica a varias líneas juntas)
      const desc = (update.desc || '').split('\n').map(l => (l.trim() ? `_${l.trim()}_` : '')).join('\n')
      const text = update.desc
        ? `${mensaje([`_Se cambió la descripción del grupo._ 📝`, porQuien(author, 'La cambió')])}\n\n${desc}`
        : mensaje([`_Se eliminó la descripción del grupo._ 📝`, porQuien(author, 'La eliminó')])
      await sock.sendMessage(jid, { text, mentions })
    }

    if (update.announce !== undefined) {
      const linea = update.announce
        ? '_El grupo se cerró, solo los admins pueden escribir._ 🔒'
        : '_El grupo se abrió, todos pueden escribir._ 🔓'
      await sock.sendMessage(jid, {
        text: mensaje([linea, porQuien(author, update.announce ? 'Lo cerró' : 'Lo abrió')]),
        mentions
      })
    }
  } catch (err) {
    console.error('❌ Error en detectGroup:', err)
  }
}

// La foto del grupo llega como mensaje de sistema
export async function detectStub(sock, raw) {
  try {
    const tiposStub = proto?.WebMessageInfo?.StubType
    if (!tiposStub || raw.messageStubType !== tiposStub.GROUP_CHANGE_ICON) return

    const jid = normalizeJid(raw.key?.remoteJid)
    if (!jid?.endsWith('@g.us')) return

    const chat = initChat(jid)
    if (!chat.detect) return

    const author = jidFromEvent(raw.participant || raw.key?.participant)
    await sock.sendMessage(jid, {
      text: mensaje(['_Se cambió la foto del grupo._ 🖼️', porQuien(author, 'La cambió')]),
      mentions: author ? [author] : []
    })
  } catch (err) {
    console.error('❌ Error en detectStub:', err)
  }
}
