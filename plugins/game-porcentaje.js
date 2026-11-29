import { getTarget, tag } from '../lib/simple.js'

// comando -> [texto, emoji]
const TIPOS = {
  gay: ['homosexual', '🏳️‍🌈'],
  lesbiana: ['lesbiana', '🏳️‍🌈'],
  imbecil: ['imbécil', '😹'],
  gilipollas: ['gilipollas', '🤡']
}

let handler = async (m, { conn, text, command }) => {
  const who = getTarget(m, '') || m.sender
  const porcentaje = Math.floor(Math.random() * 1000) + 1
  const [nombre, emoji] = TIPOS[command]

  const reply = who === m.sender || m.pn(who) === m.sender
    ? `*_¡Eres ${porcentaje}% ${nombre}!_* ${emoji}`
    : `*_${tag(m.pn(who))} es ${porcentaje}% ${nombre}._* ${emoji}`

  await conn.sendMessage(m.chat, { text: reply, mentions: [m.pn(who)] }, { quoted: m })
}

handler.help = ['gay', 'lesbiana', 'imbecil', 'gilipollas']
handler.tags = ['diversion']
handler.command = Object.keys(TIPOS)

export default handler
