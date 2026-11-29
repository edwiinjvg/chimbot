import {
  getContentType,
  downloadMediaMessage,
  normalizeMessageContent,
  areJidsSameUser
} from '@whiskeysockets/baileys'
import pino from 'pino'
import { jidFromMessage, normalizeJid } from './helpers/jid.js'
import { getAdmins, isOwnerJid } from './permissions.js'

const logger = pino({ level: 'silent' })
const isPn = jid => typeof jid === 'string' && jid.endsWith('@s.whatsapp.net')

/* ---------- Utilidades generales ---------- */

export const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
export const pick = arr => arr[Math.floor(Math.random() * arr.length)]

export function formatTime(ms) {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const mi = Math.floor((s % 3600) / 60)
  const se = s % 60
  return [h && `${h}h`, mi && `${mi}m`, (se || (!h && !mi)) && `${se}s`].filter(Boolean).join(' ')
}

// Milisegundos -> { h, m, s } (para los mensajes de cooldown)
export function hms(ms) {
  return {
    h: Math.floor(ms / 3600000),
    m: Math.floor((ms % 3600000) / 60000),
    s: Math.floor((ms % 60000) / 1000)
  }
}

export const tag = jid => '@' + String(jid).split('@')[0].split(':')[0]

const parseMentions = text =>
  [...String(text).matchAll(/@(\d{5,16})/g)].map(v => v[1] + '@s.whatsapp.net')

export const isBotJid = (sock, jid) =>
  [sock.user?.id, sock.user?.lid].some(b => b && jid && areJidsSameUser(jid, b))

// Usuario objetivo: mención > mensaje citado > número escrito
export function getTarget(m, text = '') {
  if (m.mentionedJid?.length) return m.mentionedJid[0]
  if (m.quoted?.sender) return m.quoted.sender
  const num = String(text).replace(/[^0-9]/g, '')
  if (num.length >= 8 && num.length <= 15) return num + '@s.whatsapp.net'
  return null
}

/* ---------- Enriquecimiento del mensaje ---------- */

function extractText(msg) {
  if (!msg) return ''
  if (typeof msg === 'string') return msg
  return (
    msg.text ||
    msg.caption ||
    msg.selectedButtonId ||
    msg.selectedId ||
    msg.singleSelectReply?.selectedRowId ||
    ''
  )
}

export async function smsg(sock, raw) {
  if (!raw?.message) return null
  const m = raw
  const key = m.key

  // Quita envolturas (mensajes temporales, ver una vez, etc.)
  const message = normalizeMessageContent(m.message)
  if (!message) return null
  m.mtype = getContentType(message)
  if (!m.mtype || ['protocolMessage', 'senderKeyDistributionMessage'].includes(m.mtype)) return null
  m.msg = message[m.mtype]

  m.id = key.id
  m.fromMe = !!key.fromMe
  m.isGroup = key.remoteJid.endsWith('@g.us')
  m.sender = jidFromMessage(raw, sock.user?.id)
  if (!m.sender) return null
  m.chat = m.isGroup
    ? key.remoteJid
    : isPn(key.remoteJidAlt) ? key.remoteJidAlt : key.remoteJid

  m.name = m.pushName || ''
  m.text = extractText(m.msg)
  m.mimetype = m.msg?.mimetype || ''
  m.mentionedJid = (m.msg?.contextInfo?.mentionedJid || []).map(normalizeJid)

  const downloadOpts = { logger, reuploadRequest: sock.updateMediaMessage }
  m.download = () => downloadMediaMessage(m, 'buffer', {}, downloadOpts)

  m.reply = (text, content = {}) =>
    sock.sendMessage(
      m.chat,
      { text: String(text), mentions: parseMentions(text), ...content },
      { quoted: m }
    )

  m.react = emoji =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => {})

  // "Procesando": reacciona ⏳ (o el emoji que se pase). Al terminar el comando, el handler la cambia
  // a ✅ si salió bien o a ❌ si falló o devolvió false. Los emojis están en config.js (global.reacciones).
  m.espera = (emoji = global.reacciones?.espera ?? '⏳') => {
    m.reaccionando = true
    return m.react(emoji)
  }

  // Mensaje citado
  const ctx = m.msg?.contextInfo
  if (ctx?.quotedMessage) {
    const qmsg = normalizeMessageContent(ctx.quotedMessage)
    const qtype = getContentType(qmsg)
    const q = qmsg?.[qtype]
    const qkey = {
      remoteJid: m.chat,
      fromMe: isBotJid(sock, ctx.participant),
      id: ctx.stanzaId,
      participant: ctx.participant
    }
    m.quoted = {
      key: qkey,
      message: qmsg,
      mtype: qtype,
      msg: q,
      text: extractText(q),
      mimetype: q?.mimetype || '',
      sender: normalizeJid(ctx.participant || m.chat),
      download: () => downloadMediaMessage({ key: qkey, message: qmsg }, 'buffer', {}, downloadOpts)
    }
  } else {
    m.quoted = null
  }

  // Grupo, admins y owner (los metadatos salen de una caché)
  const perms = await getAdmins(sock, m.chat, [m.sender, key.participant, key.participantAlt])
  m.groupMetadata = perms.metadata
  m.participants = perms.participants
  m.isAdmin = perms.isUserAdmin
  m.isBotAdmin = perms.isBotAdmin

  const sp = perms.senderParticipant
  m.isOwner =
    m.fromMe ||
    [m.sender, key.participant, key.participantAlt, sp?.phoneNumber, sp?.jid, sp?.id].some(isOwnerJid)

  // LID -> número (para buscar usuarios en la base de datos)
  m.pn = jid => {
    if (!jid?.endsWith('@lid')) return jid
    const p = m.participants.find(x => x.id === jid || x.lid === jid)
    return normalizeJid(isPn(p?.phoneNumber) ? p.phoneNumber : isPn(p?.jid) ? p.jid : jid)
  }

  return m
}
