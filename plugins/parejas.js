import { tag } from '../lib/simple.js'
import { caja } from '../lib/helpers/caja.js'

// .parejas: lista de todas las parejas del bot
let handler = async (m) => {
  const users = global.db.data.users
  const vistos = new Set()
  const parejas = []

  for (const [jid, u] of Object.entries(users)) {
    const otro = u.marry
    if (!otro || vistos.has(jid) || users[otro]?.marry !== jid) continue
    vistos.add(jid)
    vistos.add(otro)
    parejas.push([jid, otro])
  }

  if (!parejas.length) return m.reply('_Todavía no hay ninguna pareja, puro soltero aquí._ 😹')

  const lineas = parejas.map(([a, b], i) => ` _${i + 1}. *${tag(a)}* 💕 *${tag(b)}*_`)
  return m.reply(caja(' 💕 *「 PAREJAS 」* 💕', lineas), { mentions: parejas.flat() })
}

handler.help = ['parejas']
handler.tags = ['juegos']
handler.command = ['parejas', 'listaparejas']

export default handler