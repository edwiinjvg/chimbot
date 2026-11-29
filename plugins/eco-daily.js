import { hms } from '../lib/simple.js'
import { economia, azar } from '../lib/economia.js'

const cfg = economia.daily

let handler = async (m, { user }) => {
  const recompensa = azar(cfg.monedas)
  const xpRecompensa = azar(cfg.exp)
  const diamantesRecompensa = azar(cfg.diamantes)

  user.coins += recompensa
  user.diamonds += diamantesRecompensa
  user.exp += xpRecompensa

  return m.reply(`
- _Reclamaste tu recompensa diaria, obtuviste:_
- _*${recompensa}* monedas._ 🪙
- _*${xpRecompensa}* XP._ ✨
- _*${diamantesRecompensa}* diamantes._ 💎`.trim())
}

handler.help = ['daily', 'claim']
handler.tags = ['economia']
handler.command = ['daily', 'claim', 'diario', 'reclamar', 'recompensa']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastDaily',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_Ya reclamaste tu recompensa diaria._ ⏰\n_Puedes volver a reclamarla en ${h}h ${m}m ${s}s._`
  }
}

export default handler
