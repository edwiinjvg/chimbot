import { advertir } from '../helpers/warns.js'

// Antispam por grupo: más de 7 mensajes (de cualquier tipo) en 10 s = una advertencia; a la 3ª lo expulsa
const limite = 8
const ventana = 10_000

// "grupo|usuario" -> horas de sus últimos mensajes
const historial = new Map()

setInterval(() => {
  const ahora = Date.now()
  for (const [clave, hits] of historial) {
    if (!hits.some(t => ahora - t < ventana)) historial.delete(clave)
  }
}, 60_000).unref()

// Devuelve true si el mensaje fue spam y ya se advirtió
export default async function antispamEvent(sock, m) {
  try {
    if (!m.isGroup || m.isAdmin || m.isOwner || m.fromMe) return false

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antispam || !m.isBotAdmin) return false

    const clave = m.chat + '|' + m.sender
    const ahora = Date.now()
    const hits = (historial.get(clave) || []).filter(t => ahora - t < ventana)
    hits.push(ahora)

    if (hits.length < limite) {
      historial.set(clave, hits)
      return false
    }

    // Se reinicia la cuenta: si sigue, a los próximos 8 mensajes le cae otra
    historial.delete(clave)
    await advertir(sock, m, chat, {
      who: m.pn(m.sender),
      target: m.key.participant || m.sender,
      reason: 'spam'
    })
    return true
  } catch (e) {
    console.error('❌ Error antispam:', e)
    return false
  }
}
