import { hms } from '../lib/simple.js'
import { ECONOMIA, azar } from '../lib/economia.js'

const M = ECONOMIA.mine

let handler = async (m, { user }) => {
  const recompensa = azar(M.monedas)

  user.coins += recompensa
  user.exp += azar(M.exp)

  return m.reply(`_¡Minaste y encontraste *${recompensa}* monedas!_ ⛏️\n_Tu saldo actual es de *${user.coins}* monedas._ 💰`)
}

handler.help = ['mine']
handler.tags = ['economia']
handler.command = ['mine', 'minar']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMine',
  time: M.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar en ${h}h ${m}m ${s}s._ ⏰`
  }
}

export default handler
