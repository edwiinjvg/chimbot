import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { randomBytes } from 'crypto'
import { fileURLToPath } from 'url'
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { addExif } from '../sticker.js'
import { nombreDe } from '../simple.js'
import { getBuffer, subirArchivo } from './http.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const gifsDir = fileURLToPath(new URL('../../media/gifs/casino/', import.meta.url))
const stickersDir = fileURLToPath(new URL('../../storage/stickers/', import.meta.url))
const stickerCache = new Map()

export const gifsActivos = chat => global.db?.data?.chats?.[chat]?.gifs !== false

export async function enEspera(m, user) {
  const falta = 5000 - (Date.now() - (user.ultimaApuesta || 0))
  if (falta > 0) {
    await m.reply(`_Espera *${Math.ceil(falta / 1000)}s* para volver a jugar._ ⏳`)
    return true
  }
  user.ultimaApuesta = Date.now()
  return false
}

const nodoBiz = () => ({
  tag: 'biz',
  attrs: { actual_actors: '2', host_storage: '2', privacy_mode_ts: String(Math.floor(Date.now() / 1000)) },
  content: [
    { tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] },
    { tag: 'quality_control', attrs: { decision_id: randomBytes(20).toString('hex'), source_type: 'third_party' }, content: [{ tag: 'decision_source', attrs: { value: 'df' } }] }
  ]
})

export async function imagenConBotones(sock, chat, imagen, texto, botones, quoted) {
  const media = await prepareWAMessageMedia({ image: imagen }, { upload: sock.waUploadToServer })
  const msg = generateWAMessageFromContent(chat, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: {
          body: { text: texto || '⠀' },
          header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
          nativeFlowMessage: {
            buttons: botones.map(([nombre, id]) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: nombre, id }) }))
          }
        }
      }
    }
  }, { userJid: sock.user.id, quoted })
  await sock.relayMessage(chat, msg.message, { messageId: msg.key.id, additionalNodes: [nodoBiz()] })
  return msg
}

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

export async function sendGif(sock, chat, name, caption, quoted, extra = {}) {
  if (!gifsActivos(chat)) return false
  const file = path.join(gifsDir, `${name}.mp4`)
  if (!fs.existsSync(file)) return false

  try {
    const enviado = await sock.sendMessage(
      chat,
      { video: { url: file }, gifPlayback: true, ...(caption ? { caption } : {}), ...extra },
      { quoted }
    )
    return enviado || true
  } catch (e) {
    console.error(`❌ No se pudo enviar el gif ${name}:`, e.message)
    return false
  }
}

export async function sendSticker(sock, chat, name, quoted) {
  if (!gifsActivos(chat)) return false
  const file = path.join(stickersDir, `${name}.webp`)
  if (!fs.existsSync(file)) return false

  try {
    if (!stickerCache.has(name)) stickerCache.set(name, addExif(fs.readFileSync(file)))
    const enviado = await sock.sendMessage(chat, { sticker: stickerCache.get(name) }, { quoted })
    return enviado || true
  } catch (e) {
    console.error(`❌ No se pudo enviar el sticker ${name}:`, e.message)
    return false
  }
}

export const extraBorrarGif = 2000

export async function borrarGif(sock, chat, enviado, wait) {
  if (!enviado) return
  await sleep(wait + extraBorrarGif)
  if (enviado.key) await sock.sendMessage(chat, { delete: enviado.key }).catch(() => {})
}

export async function sendResult(sock, m, name, texto, { sticker = false, wait = 2500, mentions, fallback } = {}) {
  const enviado = (sticker && await sendSticker(sock, m.chat, name, m)) ||
                  await sendGif(sock, m.chat, name, '', m)

  await borrarGif(sock, m.chat, enviado, wait)
  return m.reply(fallback ?? texto, mentions ? { mentions } : {})
}

export const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')

const tiempoReciente = 3 * 60_000
const recientes = new Map()

export function guardarReciente(m) {
  const ahora = Date.now()
  for (const [clave, r] of recientes) if (ahora - r.hora > tiempoReciente) recientes.delete(clave)
  recientes.set(`${m.chat}|${m.sender}`, { msg: m, hora: ahora })
}

function imagenReciente(m) {
  const r = recientes.get(`${m.chat}|${m.sender}`)
  return r && Date.now() - r.hora <= tiempoReciente ? r.msg : null
}

async function fotoPerfil(conn, jids) {
  for (const jid of [...new Set(jids.filter(Boolean))]) {
    try { return await getBuffer(await conn.profilePictureUrl(jid, 'image')) } catch {}
  }
  return null
}

export const perfilDe = (conn, m, jid) => fotoPerfil(conn, [jid, m.pn(jid), jid === m.sender && m.key.participant, jid === m.sender && m.key.participantAlt])

export async function bufferFoto(conn, m, objetivo, mencionado, lado = 512) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : !mencionado ? imagenReciente(m) : null
  const buffer = src ? await src.download() : await perfilDe(conn, m, objetivo)
  if (!buffer) return null
  return sharp(buffer).resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
}

export async function linkFoto(conn, m, objetivo, mencionado) {
  const png = await bufferFoto(conn, m, objetivo, mencionado)
  if (!png) return null
  return (await subirArchivo(png, 'foto.png', 'image/png')).url
}

export const comoArchivo = png => ({ buffer: png, mime: 'image/png', nombre: 'foto.png' })

export async function sinFoto(conn, m, objetivo, usedPrefix, command) {
  const who = m.pn(objetivo)
  const quien = objetivo === m.sender ? 'tu foto de perfil' : `la foto de perfil de *${nombreDe(conn, m, who) || who.split('@')[0]}*`
  await m.reply(`- _No pude ver ${quien}, puede que esté oculta._ 🙈\n- _Manda una imagen con *${usedPrefix + command}* o responde a una imagen._`)
  return false
}
