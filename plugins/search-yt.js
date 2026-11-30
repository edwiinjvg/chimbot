import fs from 'fs'
import yts from 'yt-search'
import { fileURLToPath } from 'url'
import { enviarYoutube } from '../lib/helpers/youtube.js'

const banner = fileURLToPath(new URL('../storage/img/ytsearch.jpg', import.meta.url))
const maxResultados = 10
const duracionSesion = 60 * 60 * 1000 // la lista sirve durante 1 hora

// Última búsqueda de cada usuario (como en .apk): .yts <texto> busca,
// .yts <número> descarga el audio y .yts2 <número> el video
const sessions = new Map()
const comandosAudio = ['ytsearch', 'yts', 'youtubesearch', 'ytsmp3']
const comandosVideo = ['yts2', 'ytsmp4']

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`_Escribe lo que quieres buscar en YouTube._`)

  const session = sessions.get(m.sender)

  const eleccion = text.match(/^(\d{1,2})(?:\s+(audio|a|mp3|video|v|mp4))?$/i)
  if (eleccion && session) {
    if (session.descargando) return m.reply('_Ya estás descargando un archivo, espera..._')

    const video = session.videos[Number(eleccion[1]) - 1]
    if (!video) return m.reply(`_Elige un número de la lista (1 a ${session.videos.length})._`)

    // .yts2 / .ytsmp4 bajan el video; también sirve escribir "video" después del número
    const isAudio = !comandosVideo.includes(command) && !/^(video|v|mp4)$/i.test(eleccion[2] || '')

    session.descargando = true
    await m.espera()
    try {
      return await enviarYoutube(conn, m, video, isAudio) // false si el video es muy largo
    } catch (e) {
      console.error('❌ yts:', e.message)
      await m.reply(global.messages.error)
      return false
    } finally {
      session.descargando = false
    }
  }

  await m.espera('🔍')

  try {
    const videos = (await yts(text)).videos.slice(0, maxResultados)

    if (!videos.length) {
      await m.reply(`_No encontré nada relacionado con *${text}*._`)
      return false
    }

    const lista = videos.map((v, i) => [
      `*${i + 1}.* _*${v.title}*_`,
      `- _Autor: ${v.author?.name || 'Desconocido'}_`,
      `- _Duración: ${v.timestamp}_`,
      `- _Publicado: ${v.ago || 'N/D'}_`
    ].join('\n')).join('\n\n')

    const p = usedPrefix
    // Las instrucciones van arriba (como en .apk), para que se vean sin bajar hasta el final de la lista
    const caption =
      `- _Usa *${p}yts <número>* para descargar el audio._ 🎵\n` +
      `- _Usa *${p}yts2 <número>* para descargar el video._ 🎬\n` +
      `- _Ejemplo: *${p}yts 1* o *${p}yts2 1*_\n\n` +
      `- _*Resultados para:* ${text}_\n\n${lista}`

    if (fs.existsSync(banner)) {
      await conn.sendMessage(m.chat, { image: fs.readFileSync(banner), caption }, { quoted: m })
    } else {
      await m.reply(caption)
    }

    clearTimeout(session?.timer)
    sessions.set(m.sender, {
      descargando: false,
      videos: videos.map(v => ({ url: v.url, title: v.title, timestamp: v.timestamp, seconds: v.seconds, thumbnail: v.thumbnail || v.image })),
      timer: setTimeout(() => sessions.delete(m.sender), duracionSesion).unref()
    })
  } catch (e) {
    console.error('❌ yts:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [...comandosAudio, ...comandosVideo]
handler.registered = true

export default handler
