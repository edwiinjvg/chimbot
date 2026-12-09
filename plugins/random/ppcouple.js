import { lolhuman } from '../../lib/helpers/http.js'

let handler = async (m, { conn }) => {
  await m.espera()
  try {
    const { male, female } = await lolhuman('random/ppcouple')
    await conn.sendMessage(m.chat, { image: { url: male } }, { quoted: m })
    await conn.sendMessage(m.chat, { image: { url: female } }, { quoted: m })
  } catch (e) {
    console.error('❌ ppcouple:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['ppcouple', 'ppcp', 'fotospareja']

export default handler
