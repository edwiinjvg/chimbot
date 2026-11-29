import { hms } from '../lib/simple.js'
import { ECONOMIA, azar } from '../lib/economia.js'

const M = ECONOMIA.mine2

let handler = async (m, { user }) => {
  const minedXP = azar(M.exp)

  user.exp += minedXP

  return m.reply(`_Minaste y encontraste *${minedXP} XP*._ ✨⛏️`)
}

handler.help = ['minexp']
handler.tags = ['economia']
handler.command = ['minexp', 'mine2', 'minar2']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMineXP',
  time: M.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar *XP* en ${h}h ${m}m y ${s}s._ ⏰`
  }
}

export default handler