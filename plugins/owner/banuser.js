import { getTarget, tag } from '../../lib/simple.js'
import { isOwnerJid } from '../../lib/permissions.js'
import { normalizeJid } from '../../lib/helpers/jid.js'

let handler = async (m, { conn, text, usedPrefix, command, chat }) => {
  const objetivo = getTarget(m, text)
  if (!objetivo) return m.reply(`_Menciona, responde o escribe el número del usuario: *${usedPrefix + command} @usuario*._`)
  const jid = m.pn ? m.pn(objetivo) : objetivo
  const banear = ['banuser', 'banear'].includes(command)
  const mentions = [jid]

  if (banear && (isOwnerJid(jid) || isOwnerJid(objetivo))) return m.reply('_No puedo banear al owner del bot._')
  if (banear && normalizeJid(jid) === normalizeJid(conn.user?.id)) return m.reply('_No me puedo banear a mí mismo._')
  if (banear && !m.isOwner && m.participants?.some(p => [p.id, p.jid, p.lid, p.phoneNumber].map(normalizeJid).includes(normalizeJid(jid)) && p.admin)) {
    return m.reply('_No puedes banear a otro admin._')
  }

  const baneados = chat.baneados ??= []
  if (banear === baneados.includes(jid)) {
    return m.reply(banear ? `_*${tag(jid)}* ya estaba baneado, el bot no responde sus comandos en este grupo._ 🚫` : `_*${tag(jid)}* no estaba baneado, el bot responde sus comandos en este grupo._`, { mentions })
  }
  chat.baneados = banear ? [...baneados, jid] : baneados.filter(j => j !== jid)
  return m.reply(banear
    ? `_*${tag(jid)}* fue baneado, el bot no responderá sus comandos en este grupo._ 🚫`
    : `_*${tag(jid)}* fue desbaneado, el bot volverá a responder sus comandos en este grupo._ ✅`, { mentions })
}

handler.command = ['banuser', 'banear', 'unbanuser', 'desbanear']
handler.admin = true
handler.group = true

export default handler
