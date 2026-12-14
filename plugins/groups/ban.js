import { getTarget, isBotJid } from '../../lib/simple.js'
import { isOwnerJid, isParticipantAdmin, isGroupOwnerJid } from '../../lib/permissions.js'

let handler = async (m, { conn, text, usedPrefix, command, participants, groupMetadata }) => {
  if (!text && !m.quoted && !m.mentionedJid.length)
    return m.reply(`_Menciona a alguien, responde a su mensaje o escribe su número con *${usedPrefix + command}* para expulsarlo._ 🚪`)

  const target = getTarget(m, text)
  if (!target) return m.reply('_Número inválido._')

  const who = m.pn(target)

  if (who === m.sender) return m.reply('_¡No puedes eliminarte a ti mismo!_')
  if (isGroupOwnerJid(groupMetadata, target)) return m.reply('_¡No puedes eliminar al dueño del grupo!_')
  if (isOwnerJid(who)) return m.reply('_¡No puedes eliminar al dueño del bot!_')
  if (isBotJid(conn, target) || isParticipantAdmin(participants, target))
    return m.reply('_¡No puedes eliminar a un administrador!_')

  try {
    const res = await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
    if (String(res?.[0]?.status ?? '200') !== '200') return m.reply(global.messages.botAdmin)
  } catch (e) {
    console.error(`❌ Error en ${usedPrefix}${command}:`, e)
    return m.reply(global.messages.botAdmin)
  }
  return conn.sendMessage(m.chat, { text: '_¡Un imbécil fue eliminado con éxito!_ 🔥' })
}

handler.command = ['kick', 'ban', 'expulsar']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
