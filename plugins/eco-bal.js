import { getTarget } from '../lib/simple.js'
import { getNeedExp } from '../lib/level.js'
import { caja } from '../lib/helpers/caja.js'

let handler = async (m, { text }) => {
  const targetJid = m.pn(getTarget(m, text)) || m.sender
  const u = global.db.data.users[targetJid]

  if (!u || !u.registered) {
    return m.reply('_Ese man no está registrado, no se puede ver su balance._')
  }

  return m.reply(caja(' 💰 *「 BALANCE 」* 💰', [
    ` _Usuario: *${u.name}*_ 👤`,
    ` _Monedas: *${u.coins}*_ 🪙`,
    ` _Diamantes: *${u.diamonds}*_ 💎`,
    ` _Exp: *${u.exp}/${getNeedExp(u.level)}*_ ✨`,
    ` _Nivel: *${u.level}*_ ⭐`
  ]))
}

handler.help = ['bal [@user]']
handler.tags = ['economia']
handler.command = /^(bal|balance|wallet|dinero)$/i
handler.registered = true
handler.group = true

export default handler