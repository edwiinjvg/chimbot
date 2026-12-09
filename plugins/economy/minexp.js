import { hms, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'

const cfg = economia.minexp

const mensaje = (m, premio) => {
  const elegido = elegirSinRepetir(`minar:${m.sender}`, leerDatos('economy/mine', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '⛏️' } = item?.texto ? item : { texto: 'Minaste y encontraste {premio}' }
  const frase = texto.includes('{premio}') ? texto.replace('{premio}', premio) : `${texto} ${premio}`
  return `_¡${frase}!_ ${emoji}`.replaceAll('¡*', '*¡')
}

let handler = async (m, { user }) => {
  const minedXP = azar(cfg.exp)

  user.exp += minedXP

  return m.reply(mensaje(m, `*${minedXP}* XP`))
}

handler.command = ['minexp', 'mine3', 'minar3']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastMineXP',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de minar!_ ⛏️\n_Puedes volver a minar *XP* en ${h}h ${m}m y ${s}s._ ⏰`
  }
}

export default handler