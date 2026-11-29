import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { addExif } from '../sticker.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const gifsDir = fileURLToPath(new URL('../../storage/gifs/', import.meta.url))
const stickersDir = fileURLToPath(new URL('../../storage/stickers/', import.meta.url))
const stickerCache = new Map()

// ¿El chat tiene las animaciones activadas? (.on / .off gifs)
export const gifsActivos = chat => global.db?.data?.chats?.[chat]?.gifs !== false

// Envía varias imágenes o videos seguidos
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
// Devuelve false si no se pudo (no existe, falló o los gifs están desactivados)
export async function sendGif(sock, chat, name, caption, quoted, extra = {}) {
  if (!gifsActivos(chat)) return false
  const file = path.join(gifsDir, `${name}.mp4`)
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
export async function sendSticker(sock, chat, name, quoted) {
  if (!gifsActivos(chat)) return false
  const file = path.join(stickersDir, `${name}.webp`)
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

// Manda la animación y el texto unos segundos después, para no adelantar el resultado.
// Sin animación manda el `fallback` (el texto completo).
export async function sendResult(sock, m, name, texto, { sticker = false, wait = 2500, mentions, fallback } = {}) {
  const enviado = (sticker && await sendSticker(sock, m.chat, name, m)) ||
                  await sendGif(sock, m.chat, name, '', m)

  if (enviado) await sleep(wait)
  return m.reply(enviado ? texto : (fallback ?? texto), mentions ? { mentions } : {})
}