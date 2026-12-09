import sharp from 'sharp'
import { getTarget, tag } from '../../lib/simple.js'
import { lolhumanArchivo } from '../../lib/helpers/http.js'
import { defaultProfilePic } from '../../lib/helpers/caja.js'
import { perfilDe, comoArchivo } from '../../lib/helpers/media.js'

const cuadrada = b => sharp(b).resize(512, 512, { fit: 'cover' }).png().toBuffer()

let handler = async (m, { conn, usedPrefix }) => {
  const mencionado = getTarget(m, '')
  if (!mencionado || mencionado === m.sender) {
    await m.reply(`_Menciona o responde a alguien para darle una cachetada, por ejemplo: *${usedPrefix}cachetada @Alex*_ 🖐️`)
    return false
  }

  await m.espera('🖐️')
  try {
    const quien = await perfilDe(conn, m, m.sender) || defaultProfilePic()
    const victima = await perfilDe(conn, m, mencionado) || defaultProfilePic()
    const image = await lolhumanArchivo('creator2/slap', {}, { archivos: { img1: comoArchivo(await cuadrada(quien)), img2: comoArchivo(await cuadrada(victima)) } })
    await conn.sendMessage(m.chat, { image, caption: `_*${tag(m.sender)}* le dio una cachetada a *${tag(mencionado)}*._ 🖐️`, mentions: [m.sender, mencionado] }, { quoted: m })
  } catch (e) {
    console.error('❌ cachetada:', e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['cachetada', 'slap']

export default handler
