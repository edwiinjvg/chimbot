import { hms } from '../lib/simple.js'
import { ECONOMIA, azar } from '../lib/economia.js'

const M = ECONOMIA.mine3

let handler = async (m, { user }) => {
  const minedDiamonds = azar(M.diamantes)

  user.diamonds += minedDiamonds

  return m.reply(`_Minaste y encontraste *${minedDiamonds} diamante(s)*._ 💎`)
}

handler.help = ['mine3']
handler.tags = ['economia']
handler.command = ['mine3', 'minar3', 'minedi', 'diamantes']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMine3',
  time: M.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar diamantes en ${h}h ${m}m y ${s}s._ ⏰`
  }
}

export default handler
