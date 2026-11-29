import { getJson } from '../lib/helpers/http.js'

// Búsquedas pendientes por usuario (duran 1 hora)
const sessions = new Map()

const aptoide = {
  async search(query) {
    const res = await getJson(`https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(query)}&limit=1000`)
    if (!res.datalist?.list?.length) return []

    return res.datalist.list.map(v => ({
      name: v.name,
      size: v.size,
      version: v.file?.vername || 'N/A',
      id: v.package,
      download: v.stats?.downloads || 0
    }))
  },

  async download(id) {
    const res = await getJson(`https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(id)}&limit=1`)
    if (!res.datalist?.list?.length) throw new Error('_Aplicación no encontrada._')

    const app = res.datalist.list[0]
    return {
      img: app.icon,
      developer: app.store?.name || 'Desconocido',
      appname: app.name,
      link: app.file?.path
    }
  }
}

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!text) return conn.sendMessage(m.chat, { text: '_Escribe el nombre de la apk que quieres buscar._' }, { quoted: m })

  const session = sessions.get(m.sender)

  // Elegir una apk de la lista: .apk 1
  if (text.length <= 2 && !isNaN(text) && session) {
    if (session.download) return conn.sendMessage(m.chat, { text: '_Ya estás descargando un archivo, espera..._' }, { quoted: m })

    const choice = session.data[text - 1]
    if (!choice) return m.reply('_Elige un número de la lista._')

    await m.espera() // ⏳ mientras descarga; al terminar ✅ / ❌ (lo pone el handler)
    try {
      session.download = true
      const data = await aptoide.download(choice.id)

      const caption = `
- _*Nombre:* ${data.appname}_
- _*Desarrollador:* ${data.developer}_`.trim()

      await conn.sendMessage(m.chat, { image: { url: data.img }, caption }, { quoted: m })
      await conn.sendMessage(m.chat, {
        document: { url: data.link },
        fileName: data.appname + '.apk',
        mimetype: 'application/vnd.android.package-archive'
      }, { quoted: m })
    } catch (e) {
      console.error('❌ apk:', e.message)
      await m.reply('_Ocurrió un error al descargar el apk_.')
      return false
    } finally {
      session.download = false
    }
    return
  }

  // Buscar
  await m.espera('🔍') // la lupa mientras busca; al terminar ✅ / ❌
  const data = await aptoide.search(text)
  if (!data.length) {
    await m.reply('_No se encontraron resultados para tu búsqueda._')
    return false
  }

  const caption = data.slice(0, 20).map((v, i) => `
_*${i + 1}. ${v.name}*_
- _*Tamaño:* ${v.size}_
- _*Versión:* ${v.version}_
- _*Descargas:* ${v.download}_
- _*ID:* ${v.id}_`.trim()).join('\n\n')

  const header = `_Para descargar usa: *${usedPrefix + command}* y el número._\n_Ejemplo: *${usedPrefix + command} 1*_\n\n`

  await conn.sendMessage(m.chat, { text: header + caption }, { quoted: m })

  clearTimeout(session?.timer)
  sessions.set(m.sender, {
    download: false,
    data: data.slice(0, 20),
    timer: setTimeout(() => sessions.delete(m.sender), 3600000).unref()
  })
}

handler.command = /^(apk|aptoide)$/i
handler.registered = true

export default handler
