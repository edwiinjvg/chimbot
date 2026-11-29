import { economia } from '../lib/economia.js'

const cfg = economia.banco

let handler = async (m, { user, args, usedPrefix, command }) => {
  if (!user.registered) {
    await m.reply(`_No estás registrado. Usa el comando *${usedPrefix}reg* para registrarte._`)
    return false
  }

  // ======================
  // SALDO
  // ======================
  if (command === 'bank' || command === 'banco') {
    const total = user.coins + user.bank

    await m.reply(`- _*Saldo en el banco:* ${user.bank} monedas._ 🏦\n- _*Dinero total:* ${total} monedas._ 🪙`)
    await m.reply(`_Usa *${usedPrefix}guardar <cantidad>* para guardar monedas._ 🪙\n_Usa *${usedPrefix}retirar <cantidad>* para retirar monedas._ 💸\n_Lo que está en el banco no te lo pueden robar._ 🔒`)
    return
  }

  const cantidad = Number(args[0])

  // ======================
  // GUARDAR
  // ======================
  if (command === 'bankg' || command === 'guardar') {
    if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para guardar._')

    const minGuardar = cfg.minimo
    if (cantidad < minGuardar) {
      return m.reply(`_El monto mínimo para guardar dinero en el banco es de *${minGuardar}* monedas._`)
    }

    const comision = Math.ceil(cantidad * cfg.comision)
    const totalDescontar = cantidad + comision

    if (user.coins < totalDescontar) {
      return m.reply(`_No tienes suficientes monedas. Necesitas *${totalDescontar}* (incluyendo la comisión de *${comision}*)._`)
    }

    user.coins -= totalDescontar
    user.bank += cantidad

    return m.reply(`- _Guardaste *${cantidad}* monedas en el banco._ 🏦\n- _*Comisión cobrada:* ${comision} monedas._ 🤖\n- _*Dinero en el banco:* ${user.bank} monedas._ 🪙\n- _*Tu saldo actual:* ${user.coins} monedas_ 💰`)
  }

  // ======================
  // RETIRAR
  // ======================
  if (!Number.isInteger(cantidad) || cantidad <= 0) return m.reply('_Ingresa una cantidad válida para retirar._')

  if (user.bank < cantidad) {
    return m.reply(`_No tienes suficientes monedas en el banco. Tu saldo en el banco es de: *${user.bank}* monedas._`)
  }

  user.coins += cantidad
  user.bank -= cantidad

  return m.reply(`- _Retiraste *${cantidad}* monedas del banco._ 🏦\n- _*Dinero en el banco:* ${user.bank} monedas._ 🪙\n- _*Tu saldo actual:* ${user.coins} monedas._ 💰`)
}

handler.help = ['bank', 'guardar <cantidad>', 'retirar <cantidad>']
handler.tags = ['economia']
handler.command = ['bank', 'banco', 'bankg', 'guardar', 'bankr', 'retirar']
handler.exp = 0

export default handler