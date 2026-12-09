import { getNeedExp, subirNivel, mensajeNivel } from '../../lib/level.js'

let handler = async (m, { user }) => {
  const lvl = subirNivel(user)
  if (!lvl) {
    const falta = getNeedExp(user.level) - user.exp
    return m.reply(`_Te faltan *${falta}* de XP para subir al nivel *${user.level + 1}*._ ⚡`)
  }
  return m.reply(mensajeNivel(user, lvl))
}

handler.command = ['levelup', 'subirnivel']
handler.registered = true
handler.exp = 0

export default handler
