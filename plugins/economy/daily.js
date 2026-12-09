import { hms, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'
import { conImagen } from '../../lib/helpers/caja.js'

const cfg = economia.daily

const encabezado = m => {
  const elegido = elegirSinRepetir(`recompensa:${m.sender}`, leerDatos('economy/claim', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '🎁' } = item?.texto ? item : {}
  return texto ? `_¡${texto}!_ ${emoji}` : '_Reclamaste tu recompensa diaria, obtienes:_'
}

let handler = async (m, { conn, user }) => {
  const recompensa = azar(cfg.monedas)
  const xpRecompensa = azar(cfg.exp)
  const diamantesRecompensa = azar(cfg.diamantes)

  user.coins += recompensa
  user.diamonds += diamantesRecompensa
  user.exp += xpRecompensa

  return conImagen(conn, m, 'daily.jpg', `
- ${encabezado(m)}\n
- _*${recompensa}* monedas._ 🪙
- _*${xpRecompensa}* XP._ ✨
- _*${diamantesRecompensa}* diamantes._ 💎`.trim())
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
