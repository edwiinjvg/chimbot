import { getTarget, isBotJid, tag } from '../lib/simple.js'
import { isOwnerJid, isParticipantAdmin } from '../lib/permissions.js'

const maxWarns = 3

// Las advertencias se guardan por grupo: chat.warns[jid]
let handler = async (m, { conn, text, command, chat, participants }) => {
  switch (command) {

    // ======================
    // WARN
    // ======================
    case 'warn':
    case 'advertir': {
      const target = getTarget(m, text)
      if (!target) return m.reply('_Menciona o responde al mensaje de un usuario para advertirlo._')

      const who = m.pn(target)

      // Razón: lo que quede del texto sin la mención
      let reason = text.replace(/@\d+/g, '').trim()
      if (m.quoted && m.quoted.sender === target) reason = text
      if (!reason) reason = 'sin especificar'

      // Protecciones
      if (who === m.sender) return m.reply('_¡No puedes advertirte a ti mismo!_')
      if (isOwnerJid(who)) return m.reply('_¡No puedes advertir a mi dueño!_')
      if (isBotJid(conn, target) || isParticipantAdmin(participants, target))
        return m.reply('_¡No puedes advertir a un administrador!_')

      chat.warns[who] = (chat.warns[who] || 0) + 1
      const count = chat.warns[who]

      await m.reply(
        `- _¡${tag(who)} ha sido advertido!_\n- _*Razón:* ${reason}_\n- _*Advertencias:* ${count}/${maxWarns}_\n\n_Si alcanzas 3 advertencias, serás expulsado del grupo._ ⚠️`,
        { mentions: [who] }
      )

      if (count >= maxWarns) {
        // Sin admin el bot no puede expulsar: se avisa con el mensaje de config.js
        if (!m.isBotAdmin) return m.reply(global.messages.botAdmin)
        try {
          await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
          await m.reply(
            `_¡${tag(who)} alcanzó el máximo de *${maxWarns}* advertencias y ha sido expulsado!_`,
            { mentions: [who] }
          )
          delete chat.warns[who]
        } catch (e) {
          console.error(e)
          await m.reply('_Ocurrió un error al intentar expulsar al usuario._')
        }
      }
      return
    }

    // ======================
    // UNWARN
    // ======================
    case 'unwarn':
    case 'quitaradvertencia': {
      const target = getTarget(m, text)
      if (!target) return m.reply('_Menciona o responde al mensaje de un usuario para quitarle una advertencia._')

      const who = m.pn(target)
      if (!chat.warns[who]) {
        return m.reply(`_${tag(who)} no tiene ninguna advertencia._`, { mentions: [who] })
      }

      chat.warns[who] -= 1
      const count = chat.warns[who]
      if (count <= 0) delete chat.warns[who]

      return m.reply(
        `- _Se retiró una advertencia a ${tag(who)}._\n- _*Advertencias actuales:* ${count}/${maxWarns}_`,
        { mentions: [who] }
      )
    }

    // ======================
    // WARNLIST
    // ======================
    case 'warnlist': {
      const list = Object.entries(chat.warns).filter(([, n]) => n > 0)
      if (!list.length) return m.reply('_No hay usuarios con advertencias en este grupo._')

      let message = '*[ ADVERTENCIAS DEL GRUPO ]*\n\n'
      list.forEach(([jid, n], i) => {
        message += `- _${i + 1}. ${tag(jid)} - *${n}/${maxWarns}*_\n`
      })
      return m.reply(message, { mentions: list.map(([jid]) => jid) })
    }
  }
}

handler.help = ['warn @user <razón>', 'unwarn @user', 'warnlist']
handler.tags = ['grupo']
handler.command = ['warn', 'advertir', 'unwarn', 'quitaradvertencia', 'warnlist']
handler.group = true
handler.admin = true

export default handler
