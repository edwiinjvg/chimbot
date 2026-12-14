import { pick } from '../../lib/simple.js'
import { sendResult } from '../../lib/helpers/media.js'
import { caja } from '../../lib/helpers/caja.js'
import { buscarRival, retar, elegir, estaEligiendo } from '../../lib/pvp.js'
import { economia } from '../../lib/economy.js'

const emojis = { piedra: '🪨', papel: '📄', tijera: '✂️' }
const leGanaA = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' }
const manos = { piedra: 'piedra', papel: 'papel', tijera: 'tijera', tijeras: 'tijera' }

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const rival = buscarRival(conn, m)
  if (rival) return retar(conn, m, { juego: 'ppt', rival, args: [], usedPrefix })

  const eleccion = manos[(args[0] || '').toLowerCase()]
  if (!eleccion) {
    return m.reply(`- _Juega contra el bot con *${usedPrefix + command} <piedra|papel|tijera>*._ ✊\n- _Reta a alguien con *${usedPrefix + command} @usuario*, el que gane se lleva *${economia.ppt.premio}* monedas y al que pierda se le quitan *${Math.floor(economia.ppt.premio / 2)}*._ ⚔️`)
  }

  const bot = pick(Object.keys(emojis))
  const resultado = eleccion === bot
    ? '- _¡Empate!_ 😐'
    : leGanaA[eleccion] === bot ? '- _¡Le ganaste al bot!_ 🏆' : '- _El bot te ganó, ¡suerte para la próxima!_ 🤖'

  const completo = `${caja('   ✊ *「 PPT 」* ✌️', [`   _Tú: ${emojis[eleccion]}_ ┃ _Bot: ${emojis[bot]}_`], 13)}\n${resultado}`
  await m.react('✊')
  return sendResult(conn, m, `ppt-${eleccion}-${bot}`, resultado, { wait: 3500, fallback: completo })
}

handler.before = async (m, { conn }) => {
  if (m.isGroup || m.fromMe || !m.text) return false
  const mano = manos[m.text.trim().toLowerCase().replace(/[^a-z]/g, '')]
  if (!mano || !estaEligiendo(m.sender)) return false
  await elegir(conn, m, mano)
  return true
}

handler.command = ['rps', 'ppt', 'piedrapapel']
handler.registered = true
handler.exp = 0

export default handler
