import sharp from 'sharp'
import { getBuffer } from '../lib/helpers/http.js'
import { subirArchivo } from '../lib/helpers/upload.js'
import { defaultProfilePic } from '../lib/helpers/ui.js'
import { getTarget, tag } from '../lib/simple.js'

const api = 'https://api.some-random-api.com/canvas/'

// Efectos sobre una foto: comando -> [ruta de la API, texto (sin texto = solo la imagen)]
const efectosFoto = {
  simp: ['misc/simpcard', u => `_¡${u} es un simp certificado!_ 😆`],
  horny: ['misc/horny', u => `_${u} tiene licencia para estar horny._ 🥵`],
  wasted: ['overlay/wasted', u => `_${u} se murió._ 💀`],
  carcel: ['overlay/jail', u => `_${u} se fue preso._ 🚔`],
  passed: ['overlay/passed', u => `_${u} pasó la misión._ 🏆`],
  comunista: ['overlay/comrade', u => `_${u} es comunista._ ☭`],
  triggered: ['overlay/triggered', u => `_${u} está furioso._ 😡`],
  corazon: ['misc/heart'],
  arcoiris: ['overlay/gay'],
  vidrio: ['overlay/glass'],
  byn: ['filter/greyscale'],
  invertir: ['filter/invert'],
  sepia: ['filter/sepia'],
  pixelar: ['filter/pixelate'],
  borroso: ['filter/blur']
}
const aliasFoto = { simpcard: 'simp', jail: 'carcel', preso: 'carcel', comrade: 'comunista', heart: 'corazon', gris: 'byn', blur: 'borroso', pixel: 'pixelar' }

// Efectos con texto: comando -> ruta (el texto y el nombre los pone el bot)
const efectosTexto = {
  tweet: 'misc/tweet',
  ytcomment: 'misc/youtube-comment',
  oogway: 'misc/oogway',
  estupido: 'misc/its-so-stupid',
  mentiroso: 'misc/lied'
}
const aliasTexto = { tuit: 'tweet', comentario: 'ytcomment', stupid: 'estupido', lied: 'mentiroso' }

const esImagen = x => x && /^image\//.test(x.mimetype || '')
let linkPorDefecto = null

// Link (en catbox) de la foto a usar: la imagen mandada/citada, o la foto de perfil de la persona
async function linkFoto(conn, m, who) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : null
  let buffer = null
  if (src) buffer = await src.download()
  else {
    try { buffer = await getBuffer(await conn.profilePictureUrl(who, 'image')) } catch {}
  }
  const porDefecto = !buffer
  if (porDefecto) {
    if (linkPorDefecto) return linkPorDefecto
    buffer = defaultProfilePic()
  }
  // La API solo acepta jpg/png (los stickers son webp)
  const png = await sharp(buffer).resize(512, 512, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
  const { url } = await subirArchivo(png, 'foto.png', 'image/png')
  if (porDefecto) linkPorDefecto = url
  return url
}

const nombreDe = (m, who, user) =>
  who === m.sender ? (user.name || m.name || who.split('@')[0]) : (global.db.data.users[who]?.name || who.split('@')[0])

let handler = async (m, { conn, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const foto = aliasFoto[cmd] || (efectosFoto[cmd] ? cmd : null)
  const conTexto = aliasTexto[cmd] || (efectosTexto[cmd] ? cmd : null)

  // En los de texto, la persona es la mencionada o la del mensaje citado; si no, tú
  const who = m.pn(getTarget(m, '') || m.sender)
  let params = {}
  if (conTexto) {
    const escrito = text.replace(/@\d+/g, '').trim() || (conTexto !== 'mentiroso' && !m.mentionedJid?.length ? (m.quoted?.text || '').trim() : '')
    if (!escrito && conTexto !== 'mentiroso') {
      await m.reply(`_Escribe un texto, por ejemplo: *${usedPrefix + command} hola a todos*_`)
      return false
    }
    if (escrito.length > 150) {
      await m.reply('_El texto no puede pasar de *150* caracteres._')
      return false
    }
    const nombre = nombreDe(m, who, user)
    params = {
      tweet: { displayname: nombre, username: nombre.toLowerCase().replace(/\s+/g, ''), comment: escrito, theme: 'dark' },
      ytcomment: { username: nombre, comment: escrito },
      oogway: { quote: escrito },
      estupido: { dog: escrito },
      mentiroso: { username: nombre }
    }[conTexto]
  }

  await m.espera('🎨')
  try {
    const ruta = foto ? efectosFoto[foto][0] : efectosTexto[conTexto]
    const query = new URLSearchParams({ ...params, avatar: await linkFoto(conn, m, who) })
    const image = await getBuffer(`${api}${ruta}?${query}`, { timeout: 45_000 })
    const textoFoto = foto && efectosFoto[foto][1]
    await conn.sendMessage(m.chat, {
      image,
      ...(textoFoto ? { caption: textoFoto(`*${tag(who)}*`), mentions: [who] } : {})
    }, { quoted: m })
  } catch (e) {
    console.error(`❌ ${command}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [...Object.keys(efectosFoto), ...Object.keys(aliasFoto), ...Object.keys(efectosTexto), ...Object.keys(aliasTexto)]

export default handler
