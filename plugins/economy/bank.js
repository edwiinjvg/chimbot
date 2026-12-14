import { economia } from '../../lib/economy.js'
import { caja, conImagen } from '../../lib/helpers/caja.js'

const cfg = economia.banco

const cajaBanco = (accion, cantidad, user) => caja(' 🏦 *「 BANCO 」* 🏦', [
  ` _${accion}: *${cantidad}* monedas._ 🪙`,
  ` _En el banco: *${user.bank}* monedas._ 🏦`,
  ` _En mano: *${user.coins}* monedas._ 💰`
])

let handler = async (m, { conn, user, args, usedPrefix, command }) => {
  if (command === 'bank' || command === 'banco') {
    return m.reply(`- _Guarda monedas con *${usedPrefix}guardar <cantidad>*._ 🪙\n- _Retira monedas con *${usedPrefix}retirar <cantidad>*._ 💸\n- _Lo que está en el banco no te lo pueden robar._ 🔒`)
  }

  const cantidad = Number(args[0])

  if (['bankg', 'deposit', 'guardar', 'depositar'].includes(command)) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para guardar._')

    const minGuardar = cfg.minimo
    if (cantidad < minGuardar) {
      return m.reply(`_El monto mínimo para guardar dinero en el banco es de *${minGuardar}* monedas._`)
    }

    const comision = Math.ceil(cantidad * cfg.comision)
    const totalDescontar = cantidad + comision

    if (user.coins < totalDescontar) {
      return m.reply(`_No tienes suficientes monedas. Necesitas *${totalDescontar}* (incluyendo la comisión del bot: *${comision}*)._`)
    }

    user.coins -= totalDescontar
    user.bank += cantidad

    return conImagen(conn, m, 'bank.jpg', `${cajaBanco('Guardaste', cantidad, user)}\n- _Comisión del bot: *${comision}* monedas._ 🤖`)
  }

  if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para retirar._')

  if (user.bank < cantidad) {
    return m.reply(`- _No tienes suficientes monedas en el banco._\n- _Tu saldo en el banco es de: *${user.bank}* monedas._`)
  }

  user.coins += cantidad
  user.bank -= cantidad

  return conImagen(conn, m, 'bank.jpg', cajaBanco('Retiraste', cantidad, user))
}

handler.command = ['bank', 'banco', 'bankg', 'deposit', 'guardar', 'depositar', 'bankr', 'withdraw', 'retirar']
handler.registered = true
handler.exp = 0

export default handler