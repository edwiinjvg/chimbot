import { initChat } from '../database.js'
import { jidFromEvent, jidNumber } from '../helpers/jid.js'
import { defaultProfilePic } from '../helpers/ui.js'
import { getGroupMetadata } from '../permissions.js'
import { botCallado } from '../features.js'

// Bienvenida y despedida. Los textos se pueden cambiar con .setwelcome y .setbye
// (@user = quien entra/sale, @group = nombre del grupo).
export default async function welcomeEvent(sock, update) {
  try {
    const { id, participants, action } = update
    if (!id || !participants?.length) return
    if (action !== 'add' && action !== 'remove') return

    const chat = initChat(id)
    if (!chat.welcome || botCallado(sock, id)) return

    const metadata = await getGroupMetadata(sock, id)
    const groupName = metadata?.subject || 'el grupo'
    const groupSize = metadata?.participants?.length ?? 0
    const author = jidFromEvent(update.authorPn || update.author)

    for (const p of participants) {
      const jid = jidFromEvent(p)
      if (!jid) continue

      // Si lo expulsaron y "detect" está activo, ese evento ya lo avisa
      const kicked = action === 'remove' && author && author !== jid
      if (kicked && chat.detect) continue

      const userMention = `@${jidNumber(jid)}`
      const fill = txt => txt.replaceAll('@user', userMention).replaceAll('@group', groupName)

      const text = action === 'add'
        ? (chat.welcomeMessage
            ? fill(chat.welcomeMessage)
            : `- _¡Bienvenido a *${groupName}* *${userMention}*!_\n- _Ahora somos *${groupSize}*_.`)
        : (chat.byeMessage
            ? fill(chat.byeMessage)
            : `- _Se fue el perdedor de *${userMention}*, ojalá no vuelva nunca_.\n- _Aún quedamos *${groupSize}* ganadores._`)

      let image
      try {
        image = { url: await sock.profilePictureUrl(jid, 'image') }
      } catch {
        image = defaultProfilePic()
      }

      await sock.sendMessage(id, image
        ? { image, caption: text, mentions: [jid] }
        : { text, mentions: [jid] })
    }
  } catch (err) {
    console.error('❌ Error en welcome:', err)
  }
}
