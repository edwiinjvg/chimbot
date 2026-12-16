import { hms, readData, pickNew } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'
import { withImage } from '../../lib/helpers/caja.js'

const cfg = economia.hourly

const encabezado = m => {
  const elegido = pickNew(`recompensa:${m.sender}`, readData('economy/claim', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '🎁' } = item?.texto ? item : {}
  return texto ? `_¡${texto}!_ ${emoji}` : '_Reclamaste tu recompensa de la hora, obtienes:_'
}

let handler = async (m, { conn, user }) => {
  const recompensa = azar(cfg.monedas)
  const xpReward = azar(cfg.exp)
  const diamondReward = azar(cfg.diamantes)

  user.coins += recompensa
  user.diamonds += diamondReward
  user.exp += xpReward

  const lineas = [
    `- ${encabezado(m)}\n`,
    `- _*${recompensa}* monedas._ 🪙`,
    `- _*${xpReward}* XP._ ✨`
  ]
  if (diamondReward) lineas.push(`- _*${diamondReward}* diamante${diamondReward === 1 ? '' : 's'}._ 💎`)
  return withImage(conn, m, 'hourly.jpg', lineas.join('\n'))
}

handler.command = ['hourly', 'horario', 'hora']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastHourly',
  time: cfg.espera,
  message: ms => {
    const { m, s } = hms(ms)
    return `_¡Ya reclamaste tu recompensa de la hora!_ ⏰\n_Puedes volver a reclamarla en ${m}m ${s}s._`
  }
}

export default handler
