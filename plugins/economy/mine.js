import { hms, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'

const cfg = economia.mine

const mensaje = (m, premio) => {
  const elegido = elegirSinRepetir(`minar:${m.sender}`, leerDatos('economy/mine', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '⛏️' } = item?.texto ? item : { texto: 'Minaste y encontraste {premio}' }
  const frase = texto.includes('{premio}') ? texto.replace('{premio}', premio) : `${texto} ${premio}`
  return `_¡${frase}!_ ${emoji}`.replaceAll('¡*', '*¡')
}

let handler = async (m, { user }) => {
  const recompensa = azar(cfg.monedas)

  user.coins += recompensa
  user.exp += azar(cfg.exp)

  return m.reply(mensaje(m, `*${recompensa}* monedas`))
}

handler.command = ['mine', 'minar']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMine',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar en ${h}h ${m}m ${s}s._ ⏰`
  }
}

export default handler
