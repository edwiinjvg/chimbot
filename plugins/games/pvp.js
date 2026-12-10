import { elegir, estaEligiendo } from '../../lib/pvp.js'

const opciones = { piedra: 'piedra', papel: 'papel', tijera: 'tijera', tijeras: 'tijera' }

let handler = async (m, { conn, args, usedPrefix }) => elegir(conn, m, args[0], usedPrefix)

handler.before = async (m, { conn }) => {
  if (m.isGroup || m.fromMe || !m.text) return false
  const opcion = opciones[m.text.trim().toLowerCase().replace(/[^a-z]/g, '')]
  if (!opcion || !estaEligiendo(m.sender)) return false
  await elegir(conn, m, opcion, global.config.prefixes[0])
  return true
}

handler.command = ['elegir']
handler.registered = true
handler.allowPrivate = true
handler.exp = 0

export default handler
