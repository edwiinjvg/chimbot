import { hms, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia, azar } from '../../lib/economy.js'
import { conImagen } from '../../lib/helpers/caja.js'

const cfg = economia.hourly

const encabezado = m => {
  const elegido = elegirSinRepetir(`recompensa:${m.sender}`, leerDatos('economy/claim', []))
  const item = typeof elegido === 'string' ? { texto: elegido } : elegido
  const { texto, emoji = '🎁' } = item?.texto ? item : {}
  return texto ? `_¡${texto}!_ ${emoji}` : '_Reclamaste tu recompensa de la hora, obtienes:_'
}

let handler = async (m, { conn, user }) => {
  const recompensa = azar(cfg.monedas)
  const xpRecompensa = azar(cfg.exp)
  const diamantesRecompensa = azar(cfg.diamantes)

  user.coins += recompensa
  user.diamonds += diamantesRecompensa
  user.exp += xpRecompensa

  const lineas = [
    `- ${encabezado(m)}\n`,
    `- _*${recompensa}* monedas._ 🪙`,
    `- _*${xpRecompensa}* XP._ ✨`
  ]
  if (diamantesRecompensa) lineas.push(`- _*${diamantesRecompensa}* diamante${diamantesRecompensa === 1 ? '' : 's'}._ 💎`)
  return conImagen(conn, m, 'hourly.jpg', lineas.join('\n'))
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
