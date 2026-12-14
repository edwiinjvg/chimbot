import { getTarget, tag } from '../../lib/simple.js'
import { cuentaDe } from '../../lib/database.js'
import { getNeedExp } from '../../lib/level.js'
import { caja, conImagen } from '../../lib/helpers/caja.js'

let handler = async (m, { conn, text }) => {
  const targetJid = m.pn(getTarget(m, text)) || m.sender
  const u = cuentaDe(targetJid)

  if (!u || !u.registered) {
    return m.reply(`_*${tag(targetJid)}* no está registrado, no puedo mostrar su balance._`, { mentions: [targetJid] })
  }

  return conImagen(conn, m, 'bal.jpg', caja(' 💰 *「 BALANCE 」* 💰', [
    ` _Usuario: *${u.name}*_ 👤`,
    ` _Monedas: *${u.coins}*_ 🪙`,
    ` _Diamantes: *${u.diamonds}*_ 💎`,
    ` _Exp: *${u.exp}/${getNeedExp(u.level)}*_ ✨`,
    ` _Nivel: *${u.level}*_ ⭐`
  ]))
}

handler.command = /^(bal|balance|saldo|wallet|cartera|dinero)$/i
handler.registered = true

export default handler