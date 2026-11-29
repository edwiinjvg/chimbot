import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { addExif } from '../sticker.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const GIFS_DIR = fileURLToPath(new URL('../../storage/gifs/', import.meta.url))
const STICKERS_DIR = fileURLToPath(new URL('../../storage/stickers/', import.meta.url))
const stickerCache = new Map()

// ¿Este chat tiene las animaciones activadas? (.on gifs / .off gifs)
export const gifsActivos = chat => global.db?.data?.chats?.[chat]?.gifs !== false

// Envía varias imágenes/videos seguidos (reemplaza al viejo conn.sendSylphy).
// medias: [{ type: 'image' | 'video', url, caption? }]
export async function sendMedias(sock, chat, medias, quoted) {
  for (const [i, media] of medias.entries()) {
    await sock.sendMessage(
      chat,
      { [media.type]: { url: media.url }, ...(media.caption ? { caption: media.caption } : {}) },
      { quoted }
    )
    if (i < medias.length - 1) await sleep(700)
  }
}

// Envía storage/gifs/<nombre>.mp4 como GIF, con el texto como pie.
// Devuelve false si el archivo no existe, falla o el grupo tiene los gifs desactivados (para responder con texto normal).
export async function sendGif(sock, chat, name, caption, quoted, extra = {}) {
  if (!gifsActivos(chat)) return false
  const file = path.join(GIFS_DIR, `${name}.mp4`)
  if (!fs.existsSync(file)) return false

  try {
    await sock.sendMessage(
      chat,
      { video: { url: file }, gifPlayback: true, ...(caption ? { caption } : {}), ...extra },
      { quoted }
    )
    return true
  } catch (e) {
    console.error(`❌ No se pudo enviar el gif ${name}:`, e.message)
    return false
  }
}

// Envía storage/stickers/<nombre>.webp como sticker (con el packname y author de config.js).
// Devuelve false si el archivo no existe o falla (para usar otra forma de responder).
export async function sendSticker(sock, chat, name, quoted) {
  if (!gifsActivos(chat)) return false
  const file = path.join(STICKERS_DIR, `${name}.webp`)
  if (!fs.existsSync(file)) return false

  try {
    if (!stickerCache.has(name)) stickerCache.set(name, addExif(fs.readFileSync(file)))
    await sock.sendMessage(chat, { sticker: stickerCache.get(name) }, { quoted })
    return true
  } catch (e) {
    console.error(`❌ No se pudo enviar el sticker ${name}:`, e.message)
    return false
  }
}

// Manda la animación SOLA (sticker o GIF) y el texto aparte, unos segundos después
// para que no se vea el resultado antes de que termine de reproducirse.
// Si no existe el archivo, manda solo el texto (el `fallback` si lo pasas: una versión más
// completa, porque sin animación el texto es lo único que muestra qué salió).
//   name: nombre del archivo en storage/stickers (.webp) o storage/gifs (.mp4)
export async function sendResult(sock, m, name, texto, { sticker = false, wait = 2500, mentions, fallback } = {}) {
  const enviado = (sticker && await sendSticker(sock, m.chat, name, m)) ||
                  await sendGif(sock, m.chat, name, '', m)

  if (enviado) await sleep(wait)
  return m.reply(enviado ? texto : (fallback ?? texto), mentions ? { mentions } : {})
}