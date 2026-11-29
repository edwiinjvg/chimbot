import { getTarget, tag, hms } from '../lib/simple.js'
import { economia, azar } from '../lib/economia.js'

const cfg = economia.rob

let handler = async (m, { user }) => {
  const target = m.pn(getTarget(m, ''))

  // Si no hay un objetivo válido no se gasta el cooldown (return false)
  if (!target) {
    await m.reply('_Menciona a un usuario o responde a su mensaje para robarle._')
    return false
  }

  if (target === m.sender) {
    await m.reply('_No puedes robarte a ti mismo, gilipollas._')
    return false
  }

  const targetUser = global.db.data.users[target]
  if (!targetUser || !targetUser.registered) {
    await m.reply(`_*${tag(target)}* no está registrado, no puedes robarle._`, { mentions: [target] })
    return false
  }

  // Solo se roban monedas en mano: lo que está en el banco no se puede robar
  if (targetUser.coins < cfg.minimoVictima) {
    await m.reply(`_*${tag(target)}* no tiene suficientes monedas en mano para robarle, es un pobretón._ 😹`, { mentions: [target] })
    return false
  }

  if (Math.random() < cfg.probabilidad) {
    // --- ÉXITO: un porcentaje de lo que la víctima tenga en mano ---
    const porcentaje = cfg.porcentaje[0] + Math.random() * (cfg.porcentaje[1] - cfg.porcentaje[0])
    const monedas = Math.min(cfg.maximo, Math.floor(targetUser.coins * porcentaje))

    user.coins += monedas
    targetUser.coins -= monedas
    user.exp += cfg.exp

    return m.reply(`_¡Robo exitoso!_ 😈\n_Le robaste a *${tag(target)}* *${monedas}* monedas 🪙._`, { mentions: [m.sender, target] })
  }

  // --- FRACASO: le pagas una multa a la víctima ---
  const multa = Math.min(user.coins, azar(cfg.multa))
  user.coins -= multa
  targetUser.coins += multa

  return m.reply(`- _El robo a *${tag(target)}* falló._ 👮\n- _Te atraparon y tuviste que pagarle *${multa}* monedas._ 🪙`, { mentions: [m.sender, target] })
}

handler.help = ['rob @user']
handler.tags = ['economia']
handler.command = ['rob', 'robar']
handler.registered = true
handler.group = true
handler.exp = 0
handler.cooldown = {
  key: 'lastRob',
  time: cfg.espera,
  message: ms => {
    const { h, m, s } = hms(ms)
    return `_¡Acabaste de robar!_ ⏰\n_Puedes volver a robar en ${h}h ${m}m ${s}s._`
  }
}

export default handler