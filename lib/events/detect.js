import { proto } from '@whiskeysockets/baileys'
import { initChat } from '../database.js'
import { jidFromEvent, jidNumber, normalizeJid } from '../helpers/jid.js'

const tag = jid => `@${jidNumber(jid)}`
const authorOf = update => jidFromEvent(update.authorPn || update.author)

// ======================
// ADMINS Y EXPULSIONES  (evento: group-participants.update)
// ======================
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

      let text

      if (action === 'promote' || action === 'demote') {
        const isPromote = action === 'promote'
        text =
          `${isPromote ? '🟢 *Nuevo admin*' : '🔴 *Admin removido*'}\n\n` +
          `👤 Usuario:\n${tag(target)}\n\n` +
          `🛠️ Acción por:\n${tag(author)}`
      } else {
        // Si salió él solo, lo avisa el welcome
        if (author === target) continue
        text =
          `🚫 *Usuario expulsado del grupo*\n\n` +
          `👤 Usuario:\n${tag(target)}\n\n` +
          `🛠️ Expulsado por:\n${tag(author)}`
      }

      await sock.sendMessage(jid, { text, mentions: [target, author] })
    }
  } catch (err) {
    console.error('❌ Error en detectParticipants:', err)
  }
}

// ======================
// CAMBIOS DEL GRUPO  (evento: groups.update)
// ======================
export async function detectGroup(sock, update) {
  try {
    const jid = normalizeJid(update.id)
    if (!jid?.endsWith('@g.us')) return

    const chat = initChat(jid)
    if (!chat.detect) return

    const author = authorOf(update)
    const by = author ? `\n\n🛠️ Acción por:\n${tag(author)}` : ''
    const mentions = author ? [author] : []

    if (update.subject !== undefined) {
      await sock.sendMessage(jid, {
        text: `✏️ *Cambio de nombre del grupo*\n\n🆕 Nuevo nombre:\n${update.subject}${by}`,
        mentions
      })
    }

    if ('desc' in update) {
      await sock.sendMessage(jid, {
        text: `📝 *Cambio de descripción del grupo*\n\n${update.desc || 'Descripción eliminada'}${by}`,
        mentions
      })
    }

    if (update.announce !== undefined) {
      await sock.sendMessage(jid, {
        text: (update.announce
          ? '🔒 *Grupo cerrado*\nSolo los admins pueden escribir'
          : '🔓 *Grupo abierto*\nTodos pueden escribir') + by,
        mentions
      })
    }
  } catch (err) {
    console.error('❌ Error en detectGroup:', err)
  }
}

// ======================
// FOTO DEL GRUPO  (llega como mensaje de sistema en messages.upsert)
// ======================
export async function detectStub(sock, raw) {
  try {
    const tiposStub = proto?.WebMessageInfo?.StubType
    if (!tiposStub || raw.messageStubType !== tiposStub.GROUP_CHANGE_ICON) return

    const jid = normalizeJid(raw.key?.remoteJid)
    if (!jid?.endsWith('@g.us')) return

    const chat = initChat(jid)
    if (!chat.detect) return

    const author = jidFromEvent(raw.participant || raw.key?.participant)
    const by = author ? `\n\n🛠️ Acción por:\n${tag(author)}` : ''

    await sock.sendMessage(jid, {
      text: `🖼️ *La foto del grupo fue actualizada*${by}`,
      mentions: author ? [author] : []
    })
  } catch (err) {
    console.error('❌ Error en detectStub:', err)
  }
}
