import { areJidsSameUser } from '@whiskeysockets/baileys'
import { jidNumber } from './helpers/jid.js'

const idsOf = p => [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean)

// ======================
// CACHÉ DE METADATOS DE GRUPO
// ======================
// WhatsApp limita cuántas veces se puede pedir la info de un grupo (error "rate-overlimit").
// Por eso se guarda en memoria y se mantiene al día con los eventos del grupo
// (entra/sale alguien, cambian admins, nombre, etc.) en vez de volver a pedirla.
const CACHE_TTL = 30 * 60_000 // se vuelve a pedir como mucho cada 30 minutos
const ESPERA_ERROR = 60_000   // tras un error, 1 minuto sin volver a pedirla
const cache = new Map()       // jid -> { metadata, t }
const pendientes = new Map()  // jid -> promesa (si llegan muchos eventos a la vez, se pide una sola vez)
const fallos = new Map()      // jid -> hora del último error

export async function getGroupMetadata(sock, jid) {
  const hit = cache.get(jid)
  if (hit && Date.now() - hit.t < CACHE_TTL) return hit.metadata

  // Si acaba de fallar (por ejemplo por rate-overlimit), no insistir todavía
  if (Date.now() - (fallos.get(jid) ?? 0) < ESPERA_ERROR) return hit?.metadata ?? null

  if (!pendientes.has(jid)) {
    pendientes.set(jid, (async () => {
      try {
        const metadata = await sock.groupMetadata(jid)
        cache.set(jid, { metadata, t: Date.now() })
        fallos.delete(jid)
        return metadata
      } catch {
        fallos.set(jid, Date.now())
        return hit?.metadata ?? null
      } finally {
        pendientes.delete(jid)
      }
    })())
  }
  return pendientes.get(jid)
}

// Para Baileys (opción cachedGroupMetadata): así no pide la info del grupo cada vez que el bot
// manda un mensaje a un grupo, que es lo que causaba el rate-overlimit.
// Recibe una función que devuelve el socket, porque se configura antes de que el socket exista.
export const cachedGroupMetadata = getSock => jid => getGroupMetadata(getSock(), jid).then(m => m ?? undefined)

export const clearGroupCache = jid => (jid ? cache.delete(jid) : cache.clear())

// Actualiza los participantes guardados con un evento group-participants.update
export function updateGroupParticipants({ id, participants = [], action }) {
  const metadata = cache.get(id)?.metadata
  if (!metadata) return

  const lista = metadata.participants ||= []
  for (const p of participants) {
    const nuevo = typeof p === 'string' ? { id: p } : p
    const i = lista.findIndex(x => idsOf(x).some(a => idsOf(nuevo).some(b => areJidsSameUser(a, b))))

    if (action === 'add' && i === -1) lista.push({ admin: null, ...nuevo })
    if (action === 'remove' && i !== -1) lista.splice(i, 1)
    if (action === 'promote' && i !== -1) lista[i].admin = 'admin'
    if (action === 'demote' && i !== -1) lista[i].admin = null
  }
  metadata.size = lista.length
}

// Actualiza el nombre, la descripción, etc. con un evento groups.update
export function updateGroupInfo(update) {
  const metadata = cache.get(update.id)?.metadata
  if (!metadata) return
  for (const k of ['subject', 'desc', 'announce', 'restrict', 'memberAddMode', 'joinApprovalMode']) {
    if (k in update) metadata[k] = update[k]
  }
}

// ======================
// OWNER
// ======================
export const getOwnerNumbers = () =>
  [].concat(global.config?.owner ?? [])
    .map(o => String(o?.number ?? o).replace(/\D/g, ''))
    .filter(Boolean)

// WhatsApp a veces manda los mensajes con el LID (un número interno, ej. 12345678901234@lid)
// en vez del número de teléfono. Por eso, al conectarse, se le pregunta a WhatsApp el LID de cada
// owner (cargarLidsOwner) y también se aceptan los que se pongan a mano en config.js (owner.lid).
const ownerLids = new Set()

const lidsDeConfig = () =>
  [].concat(global.config?.owner ?? []).map(o => String(o?.lid ?? '').replace(/\D/g, '')).filter(Boolean)

export async function cargarLidsOwner(sock) {
  for (const numero of getOwnerNumbers()) {
    try {
      const lid = await sock.signalRepository?.lidMapping?.getLIDForPN(`${numero}@s.whatsapp.net`)
      if (lid) ownerLids.add(jidNumber(lid))
    } catch (e) {
      console.error(`❌ No se pudo averiguar el LID del owner ${numero}:`, e.message)
    }
  }
  return [...ownerLids]
}

export const isOwnerJid = jid => {
  if (!jid) return false
  const n = jidNumber(jid)
  return getOwnerNumbers().includes(n) || ownerLids.has(n) || lidsDeConfig().includes(n)
}

// ======================
// ADMINS
// ======================
const findParticipant = (participants, jids) =>
  participants.find(p =>
    idsOf(p).some(a => jids.some(b => b && areJidsSameUser(a, b)))
  )

export const isParticipantAdmin = (participants, jid) =>
  participants.some(p => p.admin && idsOf(p).some(a => areJidsSameUser(a, jid)))

export const isGroupOwnerJid = (metadata, jid) =>
  [metadata?.owner, metadata?.ownerPn].some(o => o && areJidsSameUser(o, jid))

export async function getAdmins(sock, from, senderJids = []) {
  const result = {
    isBotAdmin: false,
    isUserAdmin: false,
    metadata: null,
    participants: [],
    senderParticipant: null
  }

  if (!from?.endsWith('@g.us')) return result

  const metadata = await getGroupMetadata(sock, from)
  if (!metadata) return result

  const participants = metadata.participants || []
  const bot = findParticipant(participants, [sock.user?.id, sock.user?.lid])
  const user = findParticipant(participants, senderJids)

  return {
    isBotAdmin: !!bot?.admin,
    isUserAdmin: !!user?.admin,
    metadata,
    participants,
    senderParticipant: user ?? null
  }
}