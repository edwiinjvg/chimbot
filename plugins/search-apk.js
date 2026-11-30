import fs from 'fs'
import { fileURLToPath } from 'url'
import { getJson } from '../lib/helpers/http.js'
import { precios } from '../lib/economia.js'

const banner = fileURLToPath(new URL('../storage/img/apk.jpg', import.meta.url))

// Búsquedas pendientes por usuario (duran 1 hora)
const sessions = new Map()

// Aptoide da el tamaño en bytes: 161462963 -> "154 MB"
const tamaño = bytes => {
  const mb = Number(bytes) / 1048576
  if (!mb) return 'N/A'
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : mb >= 1 ? `${Math.round(mb)} MB` : `${Math.max(1, Math.round(mb * 1024))} KB`
}

const aptoide = {
  async search(query) {
    const res = await getJson(`https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(query)}&limit=1000`)
    if (!res.datalist?.list?.length) return []

    return res.datalist.list.map(v => ({
      name: v.name,
      size: tamaño(v.size),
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

const esEleccion = text => text.length <= 2 && !isNaN(text)

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!text) return conn.sendMessage(m.chat, { text: '_Escribe el nombre de la apk que quieres buscar._' }, { quoted: m })

  const session = sessions.get(m.sender)

  // Elegir una apk de la lista: .apk 1
  if (esEleccion(text) && session) {
    // Lo que no termina en descarga devuelve false para que no se cobre
    if (session.download) { await m.reply('_Ya estás descargando un archivo, espera..._'); return false }

    const choice = session.data[text - 1]
    if (!choice) { await m.reply('_Elige un número de la lista._'); return false }

    await m.espera()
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

  await m.espera('🔍')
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

  const header = `- _Usa *${usedPrefix + command} <número>* para descargar un apk._ 📲\n\n_*Resultados para:* ${text}_\n\n`

  // La lista va con la imagen de Aptoide (storage/img/apk.jpg); si no existe, solo el texto
  await conn.sendMessage(m.chat, fs.existsSync(banner)
    ? { image: fs.readFileSync(banner), caption: header + caption }
    : { text: header + caption }, { quoted: m })

  clearTimeout(session?.timer)
  sessions.set(m.sender, {
    download: false,
    data: data.slice(0, 20),
    timer: setTimeout(() => sessions.delete(m.sender), 3600000).unref()
  })
}

handler.command = /^(apk|aptoide)$/i
handler.registered = true

// Buscar es gratis; se cobra al elegir una apk de la lista
handler.diamonds = (m, { text }) => text && esEleccion(text) && sessions.has(m.sender) ? precios.descarga : 0

export default handler
