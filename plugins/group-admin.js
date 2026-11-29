import sharp from 'sharp'
import { getTarget, isBotJid, tag } from '../lib/simple.js'
import { isOwnerJid, isParticipantAdmin, isGroupOwnerJid } from '../lib/permissions.js'

const aliasComandos = {
  abrir: 'open',
  cerrar: 'close',
  admin: 'promote',
  promover: 'promote',
  unadmin: 'demote',
  degradar: 'demote',
  ban: 'kick',
  setsubject: 'setname',
  setdescription: 'setdesc'
}

// Mensajes cuando algo falla
const errores = {
  promote: '_Ocurrió un error al intentar promover al usuario. ¿El bot es administrador?_',
  demote: '_Ocurrió un error al intentar degradar al usuario. ¿El bot es administrador?_',
  kick: '_No pude expulsar al usuario. Puede que no tenga permisos._',
  setname: '_Ocurrió un error al intentar cambiar el nombre._',
  setdesc: '_Ocurrió un error al intentar cambiar la descripción._'
}

let handler = async (m, { conn, text, usedPrefix, command, participants, groupMetadata }) => {
  const cmd = aliasComandos[command] ?? command

  try {
    switch (cmd) {
      case 'open':
        await conn.groupSettingUpdate(m.chat, 'not_announcement')
        return m.react('✅')

      case 'close':
        await conn.groupSettingUpdate(m.chat, 'announcement')
        return m.react('✅')

      case 'setname':
        if (!text) return m.reply('_Escribe un nuevo nombre para el grupo._')
        if (text.length > 100) return m.reply('El nombre no puede pasar de 100 caracteres 😅')
        await conn.groupUpdateSubject(m.chat, text)
        return m.reply(`_¡El nombre del grupo ha sido cambiado a: *"${text}"* exitosamente!_`)

      case 'setdesc':
        if (!text) return m.reply('_Escribe una nueva descripción para el grupo._')
        await conn.groupUpdateDescription(m.chat, text)
        return m.reply('_¡La descripción del grupo ha sido cambiada exitosamente!_')

      case 'setpp': {
        const isImage = x => x && /^image\//.test(x.mimetype || '')
        const src = isImage(m) ? m : isImage(m.quoted) ? m.quoted : null
        if (!src) return m.reply(`🖼️ Responde a una imagen (o mándala con el comando) usando ${usedPrefix + command}`)

        const img = await sharp(await src.download())
          .resize(640, 640, { fit: 'cover' })
          .jpeg({ quality: 90 })
          .toBuffer()
        await conn.updateProfilePicture(m.chat, img)
        return m.reply('_¡Foto del grupo actualizada!_')
      }

      case 'promote':
      case 'demote': {
        if (!text && !m.quoted && !m.mentionedJid.length)
          return m.reply('_Debes mencionar o responder a alguien para usar este comando._')

        const target = getTarget(m, text)
        if (!target) {
          return m.reply(/\d/.test(text)
            ? '_El número de teléfono no es válido._'
            : '_No encontré a nadie válido para procesar._')
        }

        const who = m.pn(target)
        await conn.groupParticipantsUpdate(m.chat, [target], cmd)
        return m.reply(
          cmd === 'promote'
            ? `_¡${tag(who)} ha sido promovido a administrador!_`
            : `_¡${tag(who)} ha sido degradado a miembro!_`,
          { mentions: [who] }
        )
      }

      case 'kick': {
        if (!text && !m.quoted && !m.mentionedJid.length)
          return m.reply('_Menciona, responde o escribe un número para expulsar._')

        const target = getTarget(m, text)
        if (!target) return m.reply('_Número inválido._')

        const who = m.pn(target)

        // Protecciones
        if (who === m.sender) return m.reply('_¡No puedes eliminarte a ti mismo!_')
        if (isGroupOwnerJid(groupMetadata, target)) return m.reply('_¡No puedes eliminar al dueño del grupo!_')
        if (isOwnerJid(who)) return m.reply('_¡No puedes eliminar al dueño del bot!_')
        if (isBotJid(conn, target) || isParticipantAdmin(participants, target))
          return m.reply('_¡No puedes eliminar a un administrador!_')

        const res = await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
        if (String(res?.[0]?.status ?? '200') !== '200') return m.reply(errores.kick)
        return conn.sendMessage(m.chat, { text: '_¡Un imbécil fue eliminado con éxito!_ 🔥' })
      }
    }
  } catch (e) {
    console.error(`❌ Error en ${usedPrefix}${command}:`, e)
    return m.reply(errores[cmd] ?? global.messages.error)
  }
}

handler.help = ['open', 'close', 'promote @user', 'demote @user', 'kick @user', 'setname <texto>', 'setdesc <texto>', 'setpp']
handler.tags = ['grupo']
handler.command = [
  'open', 'abrir', 'close', 'cerrar',
  'promote', 'admin', 'promover',
  'demote', 'unadmin', 'degradar',
  'kick', 'ban',
  'setname', 'setsubject', 'setdesc', 'setdescription', 'setpp'
]
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
