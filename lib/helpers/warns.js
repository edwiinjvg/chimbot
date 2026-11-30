import { tag } from '../simple.js'

export const maxWarns = 3

// Suma una advertencia en el grupo (chat.warns[who]); al llegar a maxWarns lo expulsa
// who: número (para guardar), target: jid con el que se expulsa
export async function advertir(conn, m, chat, { who, target, reason }) {
  chat.warns[who] = (chat.warns[who] || 0) + 1
  const count = chat.warns[who]

  await m.reply(
    `- _¡${tag(who)} ha sido advertido!_\n- _*Razón:* ${reason}_\n- _*Advertencias:* ${count}/${maxWarns}_\n\n_Si alcanzas ${maxWarns} advertencias, serás expulsado del grupo._ ⚠️`,
    { mentions: [who] }
  )

  if (count < maxWarns) return
  if (!m.isBotAdmin) return m.reply(global.messages.botAdmin)

  try {
    await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
    await m.reply(
      `_¡${tag(who)} alcanzó el máximo de *${maxWarns}* advertencias y ha sido expulsado!_`,
      { mentions: [who] }
    )
    delete chat.warns[who]
  } catch (e) {
    console.error(e)
    await m.reply('_Ocurrió un error al intentar expulsar al usuario._')
  }
}
