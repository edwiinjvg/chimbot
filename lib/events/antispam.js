import { advertir } from '../helpers/warns.js'

// Antispam por grupo: si pasa cualquiera de los límites = una advertencia; a la 3ª lo expulsa
// Ráfaga: 6 mensajes en 5 s. Sostenido: 15 mensajes en 30 s (para el que manda justo por debajo de la ráfaga)
const limites = [
  { mensajes: 6, ms: 5_000 },
  { mensajes: 15, ms: 30_000 }
]
const ventana = Math.max(...limites.map(l => l.ms))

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

    const esSpam = limites.some(l => hits.filter(t => ahora - t < l.ms).length >= l.mensajes)
    if (!esSpam) {
      historial.set(clave, hits)
      return false
    }

    // Se reinicia la cuenta: si sigue, le cae otra cuando vuelva a pasar un límite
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
