import sharp from 'sharp'
import { tag } from '../simple.js'
import { advertir } from '../helpers/warns.js'
import { lolhuman, hayLolhuman } from '../helpers/http.js'

const umbralPorno = 80

export async function antipornoEvent(sock, m) {
  try {
    if (!m.isGroup || m.isAdmin || m.isOwner || m.fromMe) return false
    if (!['imageMessage', 'stickerMessage'].includes(m.mtype)) return false
    const chat = global.db.data.chats[m.chat]
    if (!chat?.antiporno || !m.isBotAdmin || !hayLolhuman()) return false

    const foto = await sharp(await m.download()).resize(512, 512, { fit: 'inside' }).png().toBuffer()
    const resultado = await lolhuman('nsfwcheck', {}, { archivos: { img: { buffer: foto, mime: 'image/png', nombre: 'foto.png' } } })
    if (!(parseFloat(String(resultado)) >= umbralPorno)) return false

    await sock.sendMessage(m.chat, { delete: m.key })
    await advertir(sock, m, chat, { who: m.pn(m.sender), target: m.key.participant || m.sender, reason: 'contenido +18' })
    return true
  } catch (e) {
    console.error('❌ Error antiporno:', e.message)
    return false
  }
}

const linkRegex = /chat\.whatsapp\.com\/[0-9A-Za-z]{20,24}/i
const channelRegex = /whatsapp\.com\/channel\/[0-9A-Za-z]{20,24}/i

export default async function antilinkEvent(sock, m) {
  try {
    if (!m.isGroup || m.isAdmin || m.isOwner || m.fromMe) return false

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antilink) return false

    const text = m.text || ''
    if (!linkRegex.test(text) && !channelRegex.test(text)) return false

    if (!m.isBotAdmin) {
      await sock.sendMessage(m.chat, {
        text: global.messages.botAdmin,
        mentions: [m.sender]
      }, { quoted: m })
      return false
    }

    try {
      if (text.includes(`https://chat.whatsapp.com/${await sock.groupInviteCode(m.chat)}`)) return false
    } catch {}

    try {
      await sock.sendMessage(m.chat, {
        text: `_*¡${tag(m.sender)}*, los links no están permitidos aquí!_`,
        mentions: [m.sender]
      }, { quoted: m })

      await sock.sendMessage(m.chat, { delete: m.key })
      await sock.groupParticipantsUpdate(m.chat, [m.key.participant || m.sender], 'remove')
    } catch (e) {
      console.error('❌ Error antilink:', e)
      await sock.sendMessage(m.chat, {
        text: `_No pude eliminar a *${tag(m.sender)}*, ocurrió un error inesperado._`,
        mentions: [m.sender]
      }, { quoted: m })
    }
    return true
  } catch (e) {
    console.error('❌ Error antilink:', e)
    return false
  }
}
