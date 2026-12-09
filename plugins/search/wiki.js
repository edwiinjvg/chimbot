import { getJson } from '../../lib/helpers/http.js'

const identidad = { 'User-Agent': 'ChimBot/1.0 (bot de WhatsApp)' }
const cortar = (texto, max) => texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, '') + '...' : texto

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const texto = (text || '').trim()
  if (!texto) {
    await m.reply(`_Escribe *${usedPrefix + command} <texto>* para buscar en Wikipedia._ 📚`)
    return false
  }

  await m.espera('🔍')
  try {
    const busqueda = await getJson(`https://es.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=${encodeURIComponent(texto)}`, { headers: identidad })
    const titulo = busqueda.query?.search?.[0]?.title
    if (!titulo) {
      await m.reply(`_No encontré resultados para *${texto}* en Wikipedia, inténtalo de nuevo._ 🔄`)
      return false
    }
    const r = await getJson(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`, { headers: identidad })
    const resumen = `- _*${r.title}*_ 📚\n\n_${cortar(r.extract || 'Sin resumen.', 1500)}_\n\n${r.content_urls?.desktop?.page || ''}`.trim()
    if (r.thumbnail?.source) {
      try {
        return await conn.sendMessage(m.chat, { image: { url: r.thumbnail.source }, caption: resumen }, { quoted: m })
      } catch {}
    }
    return m.reply(resumen)
  } catch (e) {
    console.error('❌ wiki:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['wiki', 'wikipedia']

export default handler
