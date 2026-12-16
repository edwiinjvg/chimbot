import { hms, readData, pickNew } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'
import { withImage } from '../../lib/helpers/caja.js'

const cfg = economia.daily

const encabezado = m => {
  const elegido = pickNew(`recompensa:${m.sender}`, readData('economy/claim', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '🎁' } = item?.texto ? item : {}
  return texto ? `_¡${texto}!_ ${emoji}` : '_Reclamaste tu recompensa diaria, obtienes:_'
}

let handler = async (m, { conn, user }) => {
  const recompensa = azar(cfg.monedas)
  const xpReward = azar(cfg.exp)
  const diamondReward = azar(cfg.diamantes)

  user.coins += recompensa
  user.diamonds += diamondReward
  user.exp += xpReward

  return withImage(conn, m, 'daily.jpg', `
- ${encabezado(m)}\n
- _*${recompensa}* monedas._ 🪙
- _*${xpReward}* XP._ ✨
- _*${diamondReward}* diamantes._ 💎`.trim())
}

handler.command = ['daily', 'claim', 'diario', 'reclamar', 'recompensa']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastDaily',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Ya reclamaste tu recompensa diaria!_ ⏰\n_Puedes volver a reclamarla en ${h}h ${m}m ${s}s._`
  }
}

export default handler
