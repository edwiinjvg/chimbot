// Helpers de JID. Soportan números (@s.whatsapp.net) y LIDs (@lid) de Baileys 7.
// Siempre se prefiere el número de teléfono, así la base de datos, los dueños
// y las menciones funcionan igual aunque WhatsApp mande el LID.

const isPn = jid => typeof jid === 'string' && jid.endsWith('@s.whatsapp.net')

// ======================
// BASE
// ======================
export function normalizeJid(jid) {
  if (typeof jid !== 'string') return null

  return jid
    .replace(/@c\.us$/, '@s.whatsapp.net')
    .replace(/:\d+@/, '@')
}

export const jidNumber = jid =>
  typeof jid === 'string' ? jid.split('@')[0].split(':')[0] : ''

// ======================
// DESDE MENSAJES
// ======================
export function jidFromMessage(msg, botJid) {
  const key = msg?.key
  if (!key?.remoteJid) return null

  // Mensajes enviados desde el mismo número del bot
  if (key.fromMe) return normalizeJid(botJid)

  const isGroup = key.remoteJid.endsWith('@g.us')
  const candidates = (isGroup
    ? [key.participantAlt, key.participant]
    : [key.remoteJidAlt, key.remoteJid]
  ).map(normalizeJid).filter(Boolean)

  return candidates.find(isPn) ?? candidates[0] ?? null
}

// ======================
// DESDE EVENTOS
// ======================
export function jidFromEvent(value) {
  if (!value) return null

  if (typeof value === 'string') {
    return normalizeJid(value)
  }

  if (typeof value === 'object') {
    const jid = isPn(value.phoneNumber) ? value.phoneNumber : value.id ?? value.jid
    return normalizeJid(jid)
  }

  return null
}
