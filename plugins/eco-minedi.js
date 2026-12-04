import { hms } from '../lib/simple.js'
import { economia, azar } from '../lib/economia.js'

const cfg = economia.minedi

let handler = async (m, { user }) => {
  const minedDiamonds = azar(cfg.diamantes)

  user.diamonds += minedDiamonds

  return m.reply(`_Minaste y encontraste *${minedDiamonds} diamante(s)*._ 💎⛏️`)
}

handler.command = ['mine2', 'minar2', 'minedi', 'diamantes']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMinediamonds',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar diamantes en ${h}h ${m}m y ${s}s._ ⏰`
  }
}

export default handler
