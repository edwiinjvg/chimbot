import sharp from 'sharp'

const aliasComandos = {
  setsubject: 'setname',
  setnombre: 'setname',
  setdescription: 'setdesc',
  setdescripcion: 'setdesc',
  setfoto: 'setpp'
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const cmd = aliasComandos[command] ?? command

  try {
    switch (cmd) {
      case 'setname':
        if (!text) return m.reply(`_Cambia el *nombre* del grupo con *${usedPrefix + command} <nombre>*._ ✏️`)
        if (text.length > 100) return m.reply('_El nombre no puede pasar de 100 caracteres._')
        await conn.groupUpdateSubject(m.chat, text)
        return m.reply(`_¡El nombre del grupo ha sido cambiado a: *"${text}"* exitosamente!_`)

      case 'setdesc':
        if (!text) return m.reply(`_Cambia la *descripción* del grupo con *${usedPrefix + command} <texto>*._ ✏️`)
        await conn.groupUpdateDescription(m.chat, text)
        return m.reply('_¡La descripción del grupo ha sido cambiada exitosamente!_')

      case 'setpp': {
        const isImage = x => x && /^image\//.test(x.mimetype || '')
        const src = isImage(m) ? m : isImage(m.quoted) ? m.quoted : null
        if (!src) return m.reply(`_Responde a una *imagen* o mándala con *${usedPrefix + command}* para ponerla de foto del grupo._ 🖼️`)

        const img = await sharp(await src.download())
          .resize(640, 640, { fit: 'cover' })
          .jpeg({ quality: 90 })
          .toBuffer()
        await conn.updateProfilePicture(m.chat, img)
        return m.reply('_¡Foto del grupo actualizada!_')
      }
    }
  } catch (e) {
    console.error(`❌ Error en ${usedPrefix}${command}:`, e)
    return m.reply(global.messages.botAdmin)
  }
}

handler.command = ['setname', 'setsubject', 'setnombre', 'setdesc', 'setdescription', 'setdescripcion', 'setpp', 'setfoto']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
