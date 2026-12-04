import { getTarget, tag, hms } from '../lib/simple.js'
import { cuentaDe } from '../lib/database.js'
import { economia, azar } from '../lib/economia.js'

const cfg = economia.rob

let handler = async (m, { user }) => {
  const target = m.pn(getTarget(m, ''))

  if (!target) {
    await m.reply('_Menciona a un usuario o responde a su mensaje para robarle._')
    return false
  }

  if (target === m.sender) {
    await m.reply('_No puedes robarte a ti mismo, idiota._')
    return false
  }

  const targetUser = cuentaDe(target)
  if (!targetUser || !targetUser.registered) {
    await m.reply(`_*${tag(target)}* no está registrado, no puedes robarle._`, { mentions: [target] })
    return false
  }

  if (targetUser.coins < cfg.minimoVictima) {
    await m.reply(`_*${tag(target)}* no tiene suficientes monedas para robarle, es un pobretón._ 😹`, { mentions: [target] })
    return false
  }

  if (Math.random() < cfg.probabilidad) {
    const porcentaje = cfg.porcentaje[0] + Math.random() * (cfg.porcentaje[1] - cfg.porcentaje[0])
    const monedas = Math.min(cfg.maximo, Math.floor(targetUser.coins * porcentaje))

    user.coins += monedas
    targetUser.coins -= monedas
    user.exp += cfg.exp

    return m.reply(`_¡Robo exitoso!_ 😈\n_Le robaste *${monedas}* monedas a *${tag(target)}*._ 🪙`, { mentions: [m.sender, target] })
  }

  const multa = Math.min(user.coins, azar(cfg.multa))
  user.coins -= multa
  targetUser.coins += multa

  return m.reply(`_El robo a *${tag(target)}* falló._ 👮\n_Te atrapo la polícia y tuviste que pagar una multa de *${multa}* monedas._ 🪙`, { mentions: [m.sender, target] })
}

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