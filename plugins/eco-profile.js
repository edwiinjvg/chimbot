import { getTarget, tag } from '../lib/simple.js'
import { getNeedExp } from '../lib/level.js'
import { profileImage } from '../lib/helpers/ui.js'
import { caja } from '../lib/helpers/caja.js'

let handler = async (m, { conn, text }) => {
  // mención > mensaje citado > yo
  const targetJid = m.pn(getTarget(m, text)) || m.sender
  const u = global.db.data.users[targetJid]

  if (!u) {
    return m.reply('Ese man no existe en la base de datos 💀')
  }

  // Pareja (juego .pareja)
  const mentions = [targetJid]
  let pareja = '_Pareja: *Sin pareja*_'
  if (u.marry && global.db.data.users[u.marry]) {
    pareja = `_Pareja: *${tag(u.marry)}*_ 💕`
    mentions.push(u.marry)
  }

  const caption = caja(' 👤 *「 PERFIL 」* 👤', [
    ` _Nombre: *${u.name || 'Sin registrar'}*_ 👤`,
    ` _Edad: *${u.age ?? 'N/A'}*_ 🎂`,
    ` ${pareja}`,
    ` _Monedas: *${u.coins}*_ 🪙`,
    ` _Diamantes: *${u.diamonds}*_ 💎`,
    ` _Exp: *${u.exp}/${getNeedExp(u.level)}*_ ✨`,
    ` _Nivel: *${u.level}*_ ⭐`,
    ` _Rol: *${u.role}*_ 🏷️`,
    ` _Registrado: *${u.registered ? 'Sí' : 'No'}*_ 📝`,
    ` _ID: *${u.id || 'N/A'}*_ 🆔`
  ])

  const image = await profileImage(conn, targetJid)

  if (image) {
    return conn.sendMessage(m.chat, { image, caption, mentions }, { quoted: m })
  }
  return m.reply(caption, { mentions })
}

handler.help = ['perfil [@user]', 'profile [@user]']
handler.tags = ['perfil']
handler.command = /^(profile|perfil|me)$/i
handler.registered = true
handler.group = true

export default handler