import fs from 'fs'
import yts from 'yt-search'
import { fileURLToPath } from 'url'
import { enviarYoutube } from '../lib/helpers/youtube.js'

const banner = fileURLToPath(new URL('../storage/img/ytsearch.jpg', import.meta.url))
const maxResultados = 10
const duracionSesion = 60 * 60 * 1000 // la lista sirve durante 1 hora

// Última búsqueda de cada usuario (como en .apk): .yts <texto> busca, .yts <número> descarga
const sessions = new Map()

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`_Escribe lo que quieres buscar en YouTube._\n_Ejemplo: *${usedPrefix + command} bad bunny*_`)

  const session = sessions.get(m.sender)

  // ======================
  // ELEGIR: .yts 2  (audio)  |  .yts 2 video
  // ======================
  const eleccion = text.match(/^(\d{1,2})(?:\s+(audio|a|mp3|video|v|mp4))?$/i)
  if (eleccion && session) {
    if (session.descargando) return m.reply('_Ya estás descargando un archivo, espera..._')

    const video = session.videos[Number(eleccion[1]) - 1]
    if (!video) return m.reply(`_Elige un número de la lista (1 a ${session.videos.length})._`)

    const isAudio = !/^(video|v|mp4)$/i.test(eleccion[2] || '')

    session.descargando = true
    try {
      await m.react('⌛')
      const enviado = await enviarYoutube(conn, m, video, isAudio)
      await m.react(enviado ? '✅' : '❌')
    } catch (e) {
      console.error('❌ yts:', e.message)
      await m.react('❌')
      await m.reply(global.messages.error)
    } finally {
      session.descargando = false
    }
    return
  }

  // ======================
  // BUSCAR
  // ======================
  await m.react('🔍')

  try {
    const videos = (await yts(text)).videos.slice(0, maxResultados)

    if (!videos.length) {
      await m.react('❌')
      return m.reply(`_No encontré nada relacionado con *${text}*._`)
    }

    const lista = videos.map((v, i) => [
      `*${i + 1}.* _*${v.title}*_`,
      `- _Autor: ${v.author?.name || 'Desconocido'}_`,
      `- _Duración: ${v.timestamp}_`,
      `- _Publicado: ${v.ago || 'N/D'}_`
    ].join('\n')).join('\n\n')

    const p = usedPrefix + command
    const caption = `- _*Resultados para:* ${text}_\n\n${lista}\n\n` +
      `- _Usa *${p} <número>* para descargar el audio._ 🎵\n` +
      `- _Usa *${p} <número> video* para descargar el video._ 🎬\n` +
      `- _Ejemplo: *${p} 1* o *${p} 1 video*_`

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

    await m.react('✅')
  } catch (e) {
    console.error('❌ yts:', e.message)
    await m.react('❌')
    await m.reply(global.messages.error)
  }
}

handler.help = ['ytsearch <búsqueda>', 'ytsearch <número> [video]']
handler.tags = ['buscadores']
handler.command = ['ytsearch', 'yts', 'youtubesearch']
handler.registered = true

export default handler
