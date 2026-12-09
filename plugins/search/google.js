import { lolhuman } from '../../lib/helpers/http.js'

const cortar = (texto, max) => texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, '') + '...' : texto

let handler = async (m, { text, usedPrefix, command }) => {
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(`_Escribe *${usedPrefix + command} <texto>* para buscar en Google._ 🔎`)
    return false
  }

  await m.espera('🔍')
  try {
    const resultados = (await lolhuman('gsearch', { query: texto }, { timeout: 30_000 })).slice(0, 5)
    if (!resultados.length) {
      await m.reply(`_No encontré resultados para *${texto}* en Google, inténtalo de nuevo._ 🔄`)
      return false
    }
    const items = resultados.map(r => `- _*${r.title}*_\n${r.desc ? `_${cortar(r.desc.replace(/\s+/g, ' '), 160)}_\n` : ''}${r.link}`)
    return m.reply(`- _Resultados de *${texto}*_ 🔎\n\n${items.join('\n\n')}`)
  } catch (e) {
    console.error('❌ google:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['google', 'gg', 'buscar']

export default handler
