import { hms, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'

const cfg = economia.minedi

const mensaje = (m, premio) => {
  const elegido = elegirSinRepetir(`minar:${m.sender}`, leerDatos('economy/mine', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '⛏️' } = item?.texto ? item : { texto: 'Minaste y encontraste {premio}' }
  const frase = texto.includes('{premio}') ? texto.replace('{premio}', premio) : `${texto} ${premio}`
  return `_¡${frase}!_ ${emoji}`.replaceAll('¡*', '*¡')
}

let handler = async (m, { user }) => {
  const minedDiamonds = azar(cfg.diamantes)

  user.diamonds += minedDiamonds

  return m.reply(mensaje(m, `*${minedDiamonds}* ${minedDiamonds === 1 ? 'diamante' : 'diamantes'}`))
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
