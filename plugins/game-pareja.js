import { getTarget, tag } from '../lib/simple.js'
import { initUser } from '../lib/database.js'
import { pendienteDe } from '../lib/pendientes.js'
import { caja } from '../lib/helpers/caja.js'

// Propuestas pendientes (se pierden al reiniciar; duran 1 minuto)
const pendingProposals = new Map()
const tiempoPropuesta = 60 * 1000

let handler = async (m, { conn, text, usedPrefix, command, user }) => {
  if (['pareja', 'proponer'].includes(command)) {
    if (!m.isGroup) return m.reply(global.messages.group)

    if (user.marry) {
      return m.reply(`_Ya tienes pareja, infiel de mierda._ 💔\n_*${tag(user.marry)}* date cuenta._`, { mentions: [user.marry] })
    }

    const target = m.pn(getTarget(m, ''))
    if (!target) return m.reply('_Menciona a un usuario o responde su mensaje para proponerle ser tu pareja._')

    if (target === m.sender) return m.reply('_No puedes hacerte pareja de ti mismo, rarito_ 💀')

    const targetUser = initUser(target)
    if (targetUser.marry) {
      return m.reply(`_Esa persona ya tiene pareja. Te quieren robar la pareja ${tag(targetUser.marry)}._ 💔`, { mentions: [target, targetUser.marry] })
    }

    const existing = [...pendingProposals.values()].find(p =>
      [p.proposer, p.target].some(j => j === m.sender || j === target)
    )

    if (existing) {
      const proposer = tag(existing.proposer)
      const targetTag = tag(existing.target)
      if (existing.proposer === m.sender) return m.reply(`_Ya tienes una propuesta pendiente para ${targetTag}, aún no ha respondido._`, { mentions: [existing.target] })
      if (existing.target === m.sender) return m.reply(`_Ya tienes una propuesta pendiente de ${proposer}, aún no has respondido._`, { mentions: [existing.proposer] })
      return m.reply(`_Ya hay una propuesta pendiente entre ${proposer} y ${targetTag}._`, { mentions: [existing.proposer, existing.target] })
    }

    pendingProposals.set(m.sender, { proposer: m.sender, target, timestamp: Date.now() })

    const proposer = tag(m.sender)
    const targetTag = tag(target)

    setTimeout(() => {
      if (pendingProposals.get(m.sender)?.target === target) {
        pendingProposals.delete(m.sender)
        m.reply(`_La propuesta de ${proposer} a ${targetTag} ha caducado porque no respondió a tiempo._ ⏰`, { mentions: [m.sender, target] })
      }
    }, tiempoPropuesta)

    return m.reply(
      `_*${proposer}* le propuso a ${targetTag} ser su pareja._ 💕\n\n_*${targetTag}*, tienes 1 minuto para aceptar con *${usedPrefix}aceptar* o rechazar con *${usedPrefix}rechazar*._`,
      { mentions: [m.sender, target] }
    )
  }

  if (['aceptar', 'rechazar'].includes(command)) {
    const proposal = [...pendingProposals.values()].find(p => p.target === m.sender)
    if (!proposal) {
      // Si no hay propuesta de pareja, puede ser otra cosa pendiente (un reto de apuesta, una raspadita...)
      const pendiente = pendienteDe(m.sender)
      if (pendiente) {
        return command === 'aceptar' ? pendiente.aceptar(conn, m, usedPrefix) : pendiente.rechazar(conn, m, usedPrefix)
      }
      return m.reply('_No tienes ninguna propuesta de pareja pendiente._ 🥺')
    }

    if (Date.now() - proposal.timestamp > tiempoPropuesta) {
      pendingProposals.delete(proposal.proposer)
      return m.reply('_La propuesta de pareja ha caducado._ ⏰')
    }

    pendingProposals.delete(proposal.proposer)
    const proposer = tag(proposal.proposer)
    const targetTag = tag(m.sender)

    if (command === 'rechazar') {
      return m.reply(`_*${targetTag}* rechazó la propuesta de *${proposer}*._ 💔`, { mentions: [proposal.proposer, m.sender] })
    }

    user.marry = proposal.proposer
    initUser(proposal.proposer).marry = m.sender

    return m.reply(
      `_¡Felicidades!_ 🎉\n_*${targetTag}* aceptó la propuesta de *${proposer}*. Ahora son pareja._ 💕`,
      { mentions: [proposal.proposer, m.sender] }
    )
  }

  if (['terminar', 'romper'].includes(command)) {
    if (!user.marry) return m.reply('_No tienes a quien terminarle, perdedor._ 😹')

    const partner = user.marry
    const partnerUser = global.db.data.users[partner]
    if (partnerUser) partnerUser.marry = null
    user.marry = null

    return m.reply(`_*${tag(m.sender)}* terminó con *${tag(partner)}*._ 💔`, { mentions: [m.sender, partner] })
  }

  if (['parejas', 'listaparejas'].includes(command)) {
    const users = global.db.data.users
    const vistos = new Set()
    const parejas = []

    for (const [jid, u] of Object.entries(users)) {
      const otro = u.marry
      if (!otro || vistos.has(jid) || users[otro]?.marry !== jid) continue
      vistos.add(jid)
      vistos.add(otro)
      parejas.push([jid, otro])
    }

    if (!parejas.length) return m.reply('_Todavía no hay ninguna pareja, puro soltero aquí._ 😹')

    const lineas = parejas.map(([a, b], i) => ` _${i + 1}. *${tag(a)}* 💕 *${tag(b)}*_`)
    return m.reply(caja(' 💕 *「 PAREJAS 」* 💕', lineas), { mentions: parejas.flat() })
  }

  if (user.marry) {
    return m.reply(`_Tu pareja es ${tag(user.marry)}._ 💕`, { mentions: [user.marry] })
  }
  return m.reply('_No tienes pareja, perdedor._ 😹')
}

handler.command = ['pareja', 'proponer', 'aceptar', 'rechazar', 'terminar', 'romper', 'mipareja', 'parejas', 'listaparejas']

export default handler