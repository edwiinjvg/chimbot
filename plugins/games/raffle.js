import { tag } from '../../lib/simple.js'

let handler = async (m, { conn, args, participants, usedPrefix, command }) => {
  const objeto = args.join(' ').trim()
  if (!objeto) return m.reply(`_Sortea algo entre todos con *${usedPrefix + command} <premio>*, por ejemplo: *${usedPrefix + command} un ban*._ 🎁`)

  if (!participants.length) {
    return m.reply('_No hay suficientes participantes en el grupo para realizar un sorteo._')
  }

  const ganador = participants[Math.floor(Math.random() * participants.length)]
  const jid = ganador.phoneNumber || ganador.id

  await conn.sendMessage(m.chat, {
    text: `- _¡Sorteo de *${objeto}*! 🎉_\n- _El ganador es... *¡${tag(jid)}!*_ 🏆`,
    mentions: [jid]
  }, { quoted: m })
}

handler.command = ['raffle', 'giveaway', 'sorteo']
handler.group = true

export default handler
