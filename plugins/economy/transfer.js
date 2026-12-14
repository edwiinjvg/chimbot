import { getTarget, tag } from '../../lib/simple.js'
import { cuentaDe } from '../../lib/database.js'
import { economia } from '../../lib/economy.js'

const cfg = economia.transferMonedas

let handler = async (m, { user, args, usedPrefix, command }) => {
  if (args[0] === undefined) {
    return m.reply(`- _Pásale monedas a alguien con *${usedPrefix}${command} <cantidad> @usuario*._ 🪙\n- _Comisión: *${cfg.comision * 100}%*. Mínimo: *${cfg.minimo}* monedas._`)
  }

  const cantidad = Number(args[0])
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return m.reply(`_Ingresa una cantidad válida para transferir._`)
  }

  if (cantidad < cfg.minimo) {
    return m.reply(`_La cantidad mínima para transferir es de *${cfg.minimo}* monedas._`)
  }

  const target = m.pn(getTarget(m, ''))
  if (!target) return m.reply(`_Menciona a alguien o responde a su mensaje con *${usedPrefix + command} <cantidad>* para pasarle monedas._ 🪙`)

  if (target === m.sender) {
    return m.reply('_No puedes transferirte monedas a ti mismo, idiota._')
  }

  const targetUser = cuentaDe(target)
  if (!targetUser || !targetUser.registered) {
    return m.reply(`_*${tag(target)}* no está registrado, no puedes transferirle._`, { mentions: [target] })
  }

  const comision = Math.ceil(cantidad * cfg.comision)
  const totalDescontar = cantidad + comision

  if (user.coins < totalDescontar) {
    return m.reply(`_No tienes suficientes monedas para transferir. Necesitas *${totalDescontar}* (incluyendo la comisión de *${comision}*)._`)
  }

  user.coins -= totalDescontar
  targetUser.coins += cantidad

  return m.reply([
    '- _Transferencia exitosa_ ✅',
    '',
    `- _Enviaste: *${cantidad}* monedas._ 🪙`,
    `- _Saldo de *${tag(m.sender)}*: *${user.coins}* monedas._ 💰`,
    `- _Saldo de *${tag(target)}*: *${targetUser.coins}* monedas._ 💰`,
    `- _Comisión del bot: *${comision}* monedas._ 🤖`
  ].join('\n'), { mentions: [m.sender, target] })
}

handler.command = ['trans', 'transferir', 'transfer', 'transfer1', 'trans1', 'transferir1']
handler.group = true
handler.registered = true
handler.exp = 0

export default handler
