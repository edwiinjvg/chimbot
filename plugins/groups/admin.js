import { getTarget, tag } from '../../lib/simple.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const promover = ['promote', 'admin', 'promover'].includes(command)

  if (!text && !m.quoted && !m.mentionedJid.length)
    return m.reply(`_Menciona a alguien o responde a su mensaje con *${usedPrefix + command}* para ${promover ? 'darle admin' : 'quitarle el admin'}._ 👑`)

  const target = getTarget(m, text)
  if (!target) {
    return m.reply(/\d/.test(text)
      ? '_El número de teléfono no es válido._'
      : '_No encontré a nadie válido para procesar._')
  }

  const who = m.pn(target)
  try {
    await conn.groupParticipantsUpdate(m.chat, [target], promover ? 'promote' : 'demote')
  } catch (e) {
    console.error(`❌ Error en ${usedPrefix}${command}:`, e)
    return m.reply(global.messages.botAdmin)
  }
  return m.reply(
    promover
      ? `_¡${tag(who)} ha sido promovido a administrador!_`
      : `_¡${tag(who)} ha sido degradado a miembro!_`,
    { mentions: [who] }
  )
}

handler.command = ['promote', 'admin', 'promover', 'demote', 'unadmin', 'degradar']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
