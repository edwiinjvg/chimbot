import { jidNumber } from '../lib/helpers/jid.js'
import { createSticker } from '../lib/sticker.js'

const fotoPorDefecto = 'https://telegra.ph/file/320b066dc81928b782c7b.png'

// Nombre registrado, o el del perfil de WhatsApp, o el número
const nameOf = (jid, fallback = '') =>
  global.db.data.users[jid]?.name || fallback || jidNumber(jid)

let handler = async (m, { conn, args }) => {
  let texto
  if (args.length >= 1) {
    texto = args.join(' ')
  } else if (m.quoted && m.quoted.text) {
    texto = m.quoted.text
  } else {
    return m.reply('_Responde a un mensaje o escribe un texto para crear una cita._')
  }

  if (texto.length > 100) {
    return m.reply('_El texto no puede superar los 100 carácteres._')
  }

  const quien = m.quoted ? m.pn(m.quoted.sender) : m.sender
  const nombre = m.quoted ? nameOf(quien) : nameOf(quien, m.name)
  const fotoPerfil = await conn.profilePictureUrl(quien, 'image').catch(() => fotoPorDefecto)

  await m.react('⌛')

  try {
    const res = await fetch('https://qc.botcahx.eu.org/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'quote',
        format: 'png',
        backgroundColor: '#000000',
        width: 512,
        height: 768,
        scale: 2,
        messages: [{
          entities: [],
          avatar: true,
          from: { id: 1, name: nombre, photo: { url: fotoPerfil } },
          text: texto,
          replyMessage: {}
        }]
      }),
      signal: AbortSignal.timeout(30_000)
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const json = await res.json()
    const sticker = await createSticker(Buffer.from(json.result.image, 'base64'))

    await conn.sendMessage(m.chat, { sticker }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    console.error('❌ qc:', e.message)
    await m.react('❌')
    await m.reply(global.messages.error)
  }
}

handler.help = ['qc <texto>']
handler.tags = ['stickers']
handler.command = /^(qc|quotely)$/i

export default handler
