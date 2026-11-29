import { getTarget, tag } from '../lib/simple.js'
import { initUser } from '../lib/database.js'
import { addExp, getNeedExp } from '../lib/level.js'

// Solo el owner: dar y quitar monedas, diamantes y XP para hacer pruebas.
//   .addmonedas 5000              -> te suma a ti
//   .adddiamantes 50 @usuario     -> le suma a otro (mención o respondiendo a su mensaje)
//   .addxp 500                    -> suma XP y sube de nivel si alcanza (con sus premios, como al jugar)
//   .quitarmonedas 1000           -> te quita (el saldo nunca baja de 0)
//   .quitarxp 100                 -> quita XP del nivel actual (no baja de nivel)
// Cortos: 1 = monedas, 2 = diamantes, 3 = XP  (.add1 .add2 .add3 / .remove1 .remove2 .remove3).
// .add y .remove solos explican cuál es cuál.

const tipos = {
  monedas: { campo: 'coins', nombre: 'monedas', emoji: '🪙' },
  diamantes: { campo: 'diamonds', nombre: 'diamantes', emoji: '💎' },
  xp: { campo: 'exp', nombre: 'XP', emoji: '✨' }
}

// comando -> [tipo, sumar (true) o quitar (false)]
const operaciones = {
  addmonedas: ['monedas', true], addcoins: ['monedas', true], darmonedas: ['monedas', true],
  adddiamantes: ['diamantes', true], adddiamonds: ['diamantes', true], dardiamantes: ['diamantes', true],
  addxp: ['xp', true], addexp: ['xp', true], darxp: ['xp', true],
  quitarmonedas: ['monedas', false], removecoins: ['monedas', false], delmonedas: ['monedas', false],
  quitardiamantes: ['diamantes', false], removediamonds: ['diamantes', false], deldiamantes: ['diamantes', false],
  quitarxp: ['xp', false], removexp: ['xp', false], delxp: ['xp', false],
  // cortos: 1 = monedas, 2 = diamantes, 3 = XP
  add1: ['monedas', true], add2: ['diamantes', true], add3: ['xp', true],
  remove1: ['monedas', false], remove2: ['diamantes', false], remove3: ['xp', false]
}

let handler = async (m, { args, usedPrefix, command }) => {
  const p = usedPrefix

  // .add y .remove solos: explican cuál es cuál
  if (command === 'add' || command === 'remove') {
    const [cmd, verbo] = command === 'add' ? ['add', 'agregar'] : ['remove', 'quitar']
    return m.reply([
      `- _Usa *${p}${cmd}1 <cantidad> [@usuario]* para ${verbo} monedas._ 🪙`,
      `- _Usa *${p}${cmd}2 <cantidad> [@usuario]* para ${verbo} diamantes._ 💎`,
      `- _Usa *${p}${cmd}3 <cantidad> [@usuario]* para ${verbo} XP._ ✨`
    ].join('\n'))
  }

  const [nombreTipo, sumar] = operaciones[command]
  const tipo = tipos[nombreTipo]
  const cantidad = Number(args.find(a => !a.startsWith('@')))

  // Solo números enteros positivos: para quitar están los comandos .remove / .quitar...
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    await m.reply(`- _Usa *${usedPrefix + command} <cantidad> [@usuario]*._\n- _Sin mención es para ti._`)
    return false
  }

  const jid = m.pn(getTarget(m, '')) || m.sender
  const user = initUser(jid)
  const quien = jid === m.sender ? 'Tu saldo' : `Saldo de *${tag(jid)}*`

  // XP: al sumar se sube de nivel si alcanza (con los premios de cada nivel); al quitar no se baja de nivel
  if (nombreTipo === 'xp') {
    let lineas
    if (sumar) {
      const nivelAntes = user.level
      const subio = addExp(user, cantidad)
      lineas = [`- _Se agregaron *${cantidad}* XP._ ✨`]
      if (subio) {
        lineas.push(`- _Subió del nivel *${nivelAntes}* al *${user.level}*._ 🔥`)
        lineas.push(`- _Premio por subir: *${subio.monedas}* monedas y *${subio.diamantes}* diamantes._ 🎁`)
        if (subio.role) lineas.push(`- _Nuevo rol: *${subio.role}*._ 🏷️`)
      }
    } else {
      const quitado = Math.min(cantidad, user.exp)
      user.exp -= quitado
      lineas = [`- _Se quitaron *${quitado}* XP._ ✨`]
      if (quitado < cantidad) lineas.push('- _No se baja de nivel: solo se quita la XP del nivel actual._')
    }
    lineas.push(`- _${quien}: nivel *${user.level}*, *${user.exp}/${getNeedExp(user.level)}* XP._`)
    return m.reply(lineas.join('\n'), { mentions: [jid] })
  }

  const antes = user[tipo.campo]
  user[tipo.campo] = sumar ? antes + cantidad : Math.max(0, antes - cantidad)
  const cambio = Math.abs(user[tipo.campo] - antes)

  return m.reply(
    `- _Se ${sumar ? 'agregaron' : 'quitaron'} *${cambio}* ${tipo.nombre}._ ${tipo.emoji}\n- _${quien}: *${user[tipo.campo]}* ${tipo.nombre}._`,
    { mentions: [jid] }
  )
}

handler.help = ['add1/add2/add3 <cantidad> [@user]', 'remove1/remove2/remove3 <cantidad> [@user]']
handler.tags = ['owner']
handler.command = [...Object.keys(operaciones), 'add', 'remove']
handler.owner = true
handler.allowPrivate = true // también por privado aunque esté antiprivate
handler.exp = 0

export default handler
