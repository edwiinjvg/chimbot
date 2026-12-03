import { lolhumanArchivo, hayLolhuman } from '../lib/helpers/http.js'

const leerLink = texto => {
  const link = (texto || '').match(/(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?/i)?.[0]
  return link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : null
}

let handler = async (m, { conn, text }) => {
  const link = leerLink(text)
  if (!link) {
    await m.reply('_Escribe el link de la página que quieres capturar._ 🖥️')
    return false
  }
  if (!hayLolhuman()) {
    await m.reply('_Este comando todavía no está configurado._')
    return false
  }

  await m.espera('🖥️')
  try {
    const image = await lolhumanArchivo('ssweb', { url: link }, { timeout: 60_000 })
    await conn.sendMessage(m.chat, { image, caption: `_${link}_ 🖥️` }, { quoted: m })
  } catch (e) {
    console.error('❌ ssweb:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['ssweb', 'captura', 'screenshot']

export default handler
