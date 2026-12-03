import sharp from 'sharp'
import { nombreDe, getTarget, tag } from '../lib/simple.js'
import { getBuffer, subirArchivo, lolhuman, lolhumanArchivo, hayLolhuman } from '../lib/helpers/http.js'
import { caja, defaultProfilePic } from '../lib/helpers/caja.js'

const api = 'https://api.some-random-api.com/canvas/'

const efectosFoto = {
  simp: 'misc/simpcard',
  horny: 'misc/horny',
  wasted: 'overlay/wasted',
  carcel: 'overlay/jail',
  passed: 'overlay/passed',
  comunista: 'overlay/comrade',
  triggered: 'overlay/triggered',
  corazon: 'misc/heart',
  arcoiris: 'overlay/gay',
  vidrio: 'overlay/glass',
  byn: 'filter/greyscale',
  invertir: 'filter/invert',
  sepia: 'filter/sepia',
  pixelar: 'filter/pixelate',
  borroso: 'filter/blur'
}
const aliasFoto = { simpcard: 'simp', jail: 'carcel', preso: 'carcel', comrade: 'comunista', heart: 'corazon', gris: 'byn', blur: 'borroso', pixel: 'pixelar' }

const efectosTexto = {
  tweet: 'misc/tweet',
  ytcomment: 'misc/youtube-comment',
  oogway: 'misc/oogway',
  estupido: 'misc/its-so-stupid',
  mentiroso: 'misc/lied'
}
const aliasTexto = { tuit: 'tweet', comentario: 'ytcomment', stupid: 'estupido', lied: 'mentiroso' }

const efectosLol = {
  zombie: 'zombie-effect',
  deepfry: 'deepfry',
  sebusca: 'creator1/wanted',
  rip: 'creator1/rip',
  lapiz: 'editor/pencil',
  toanime: 'imagetoanime'
}
const aliasLol = { wanted: 'sebusca', pencil: 'lapiz', dibujo: 'lapiz', aanime: 'toanime' }

const filtros = ['1977', 'aden', 'brannan', 'brooklyn', 'clarendon', 'earlybird', 'gingham', 'hudson', 'inkwell', 'kelvin', 'lark', 'lofi', 'maven', 'mayfair', 'moon', 'nashville', 'perpetua', 'reyes', 'rise', 'slumber', 'stinson', 'toaster', 'valencia', 'walden', 'willow', 'xpro2']

const logos = {
  neon: 'textprome/neon', neonverde: 'textprome/greenneon', futurista: 'textprome/futureneon', glitch: 'textprome2/glitch',
  blackpink: 'textprome/blackpink', rayo: 'textprome/thunder', magma: 'textprome/magma', terror: 'textprome/horrorblood',
  toxico: 'textprome/toxic', hielo: 'textprome/icecold', joker: 'textprome/jokerlogo', holograma: 'textprome/holographic',
  graffiti: 'textprome/wonderfulgraffiti', arena: 'textprome/sandwriting', fresa: 'textprome/strawberry', harrypotter: 'textprome/harrypotter',
  minion: 'textprome/minion', pared: 'textprome/breakwall', fuegos: 'textprome/fireworksparkle', marvel: 'textprome2/marvelstudio',
  avengers: 'textprome2/avenger', espacio: 'textprome2/space', acero: 'textprome2/steel3d', lobo: 'textprome2/wolflogo',
  dorado: 'ephoto1/glittergold', oro: 'ephoto1/luxurygold', galaxia: 'ephoto1/galaxystyle', estrellas: 'ephoto1/starsnight',
  freefire: 'ephoto1/freefire', gamer: 'ephoto1/logogaming', fps: 'ephoto1/fpslogo', pubg: 'ephoto1/pubgmaskot',
  ml: 'ephoto1/mlwall', hacker: 'ephoto1/anonymhacker', vidrio: 'ephoto1/wetglass', madera: 'ephoto1/wooden3d',
  nieve: 'ephoto1/snow3d', corazon: 'ephoto1/heartshaped', pastel: 'ephoto1/birthdaycake', youtube: 'ephoto1/goldplaybutton',
  llamas: 'photooxy1/flamming', humo: 'photooxy1/smoke', sombra: 'photooxy1/shadow', quemado: 'photooxy1/burnpaper', rosa: 'photooxy1/golderrose'
}
const maxLogo = 40

const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')
const tiempoReciente = 3 * 60_000
const recientes = new Map()

function guardarReciente(m) {
  const ahora = Date.now()
  for (const [clave, r] of recientes) if (ahora - r.hora > tiempoReciente) recientes.delete(clave)
  recientes.set(`${m.chat}|${m.sender}`, { msg: m, hora: ahora })
}

function imagenReciente(m) {
  const r = recientes.get(`${m.chat}|${m.sender}`)
  return r && Date.now() - r.hora <= tiempoReciente ? r.msg : null
}

async function fotoPerfil(conn, jids) {
  for (const jid of [...new Set(jids.filter(Boolean))]) {
    try { return await getBuffer(await conn.profilePictureUrl(jid, 'image')) } catch {}
  }
  return null
}

const perfilDe = (conn, m, jid) => fotoPerfil(conn, [jid, m.pn(jid), jid === m.sender && m.key.participant, jid === m.sender && m.key.participantAlt])

async function bufferFoto(conn, m, objetivo, mencionado, lado = 512) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : !mencionado ? imagenReciente(m) : null
  const buffer = src ? await src.download() : await perfilDe(conn, m, objetivo)
  if (!buffer) return null
  return sharp(buffer).resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
}

async function linkFoto(conn, m, objetivo, mencionado) {
  const png = await bufferFoto(conn, m, objetivo, mencionado)
  if (!png) return null
  return (await subirArchivo(png, 'foto.png', 'image/png')).url
}

const comoArchivo = png => ({ buffer: png, mime: 'image/png', nombre: 'foto.png' })

async function sinFoto(conn, m, objetivo, usedPrefix, command) {
  const who = m.pn(objetivo)
  const quien = objetivo === m.sender ? 'tu foto de perfil' : `la foto de perfil de *${nombreDe(conn, m, who) || who.split('@')[0]}*`
  await m.reply(`- _No pude ver ${quien}, puede que esté oculta._ 🙈\n- _Manda una imagen con *${usedPrefix + command}* o responde a una imagen._`)
  return false
}

async function sinLolhuman(m) {
  await m.reply(m.isOwner
    ? '_Falta la key de lolhuman: ponla en *global.lolhuman.key* de config.js y reinicia el bot._'
    : '_Este comando todavía no está configurado._')
  return false
}

const listaEnFilas = (nombres, porFila) => {
  const filas = []
  for (let i = 0; i < nombres.length; i += porFila) filas.push(` _${nombres.slice(i, i + porFila).join(' · ')}_`)
  return filas
}

async function logo(conn, m, text, usedPrefix) {
  const [estilo, ...resto] = (text || '').trim().split(/\s+/)
  const ruta = logos[(estilo || '').toLowerCase()]
  const escrito = resto.join(' ').trim()
  if (!ruta || !escrito) {
    const lista = caja(' 🔠 *「 LOGOS 」* 🔠', listaEnFilas(Object.keys(logos), 3), 18)
    await m.reply(`${lista}\n- _Usa *${usedPrefix}logo <estilo> <texto>*, por ejemplo: *${usedPrefix}logo neon ChimBot*_\n- _En *glitch*, *marvel*, *avengers*, *espacio*, *acero* y *lobo* puedes separar dos textos con *|*._`)
    return false
  }
  if (escrito.length > maxLogo) {
    await m.reply(`_El texto no puede pasar de *${maxLogo}* caracteres._`)
    return false
  }
  await m.espera('🔠')
  const [uno, dos] = escrito.split('|').map(t => t.trim())
  const params = ruta.startsWith('textprome2/')
    ? { text1: uno || escrito, text2: dos || uno.split(' ').slice(1).join(' ') || ' ' }
    : { text: escrito.replace(/\s*\|\s*/g, ' ') }
  const image = await lolhumanArchivo(ruta, params, { timeout: 60_000 })
  await conn.sendMessage(m.chat, { image }, { quoted: m })
}

async function filtro(conn, m, text, usedPrefix, command) {
  const nombre = (text || '').trim().toLowerCase().split(/\s+/)[0]
  if (!filtros.includes(nombre)) {
    await m.reply(`${caja(' 🎞️ *「 FILTROS 」* 🎞️', listaEnFilas(filtros, 4), 18)}\n- _Usa *${usedPrefix}filtro <nombre>* respondiendo a una foto, por ejemplo: *${usedPrefix}filtro clarendon*_`)
    return false
  }
  await m.espera('🎞️')
  const png = await bufferFoto(conn, m, m.sender, false, 1024)
  if (!png) return sinFoto(conn, m, m.sender, usedPrefix, command)
  const image = await lolhumanArchivo(`filter/${nombre}`, {}, { archivos: { img: comoArchivo(png) } })
  await conn.sendMessage(m.chat, { image }, { quoted: m })
}

async function edad(conn, m, objetivo, mencionado, usedPrefix, command) {
  await m.espera('👀')
  const png = await bufferFoto(conn, m, objetivo, mencionado, 768)
  if (!png) return sinFoto(conn, m, objetivo, usedPrefix, command)
  let años
  try {
    años = await lolhuman('agedetect', {}, { archivos: { img: comoArchivo(png) } })
  } catch {
    años = null
  }
  if (!Number.isFinite(Number(años))) {
    await m.reply('_No encontré ninguna cara en la foto._ 🙈')
    return false
  }
  const esFotoAjena = esImagen(m) || esImagen(m.quoted)
  if (objetivo !== m.sender && !esFotoAjena) {
    return m.reply(`_*${tag(objetivo)}* aparenta *${años}* años._ 👀`, { mentions: [objetivo] })
  }
  return m.reply(`_${esFotoAjena ? 'En la foto aparenta' : 'Aparentas'} *${años}* años._ 👀`)
}

async function cachetada(conn, m, mencionado, usedPrefix) {
  if (!mencionado || mencionado === m.sender) {
    await m.reply(`_Menciona o responde a alguien para darle una cachetada, por ejemplo: *${usedPrefix}cachetada @usuario*_ 🖐️`)
    return false
  }
  await m.espera('🖐️')
  const quien = await perfilDe(conn, m, m.sender) || defaultProfilePic()
  const victima = await perfilDe(conn, m, mencionado) || defaultProfilePic()
  const cuadrada = b => sharp(b).resize(512, 512, { fit: 'cover' }).png().toBuffer()
  const image = await lolhumanArchivo('creator2/slap', {}, { archivos: { img1: comoArchivo(await cuadrada(quien)), img2: comoArchivo(await cuadrada(victima)) } })
  await conn.sendMessage(m.chat, { image, caption: `_*${tag(m.sender)}* le dio una cachetada a *${tag(mencionado)}*._ 🖐️`, mentions: [m.sender, mencionado] }, { quoted: m })
}

let handler = async (m, { conn, text, command, usedPrefix, user }) => {
  const cmd = command.toLowerCase()
  const mencionado = getTarget(m, '')
  const objetivo = mencionado || m.sender
  const lol = aliasLol[cmd] || (efectosLol[cmd] ? cmd : null)

  if (['logo', 'logos', 'filtro', 'filtros', 'edad', 'cachetada', 'slap'].includes(cmd) || lol) {
    if (!hayLolhuman()) return sinLolhuman(m)
    try {
      if (cmd === 'logo' || cmd === 'logos') return await logo(conn, m, text, usedPrefix)
      if (cmd === 'filtro' || cmd === 'filtros') return await filtro(conn, m, text, usedPrefix, command)
      if (cmd === 'edad') return await edad(conn, m, objetivo, !!mencionado, usedPrefix, command)
      if (cmd === 'cachetada' || cmd === 'slap') return await cachetada(conn, m, mencionado, usedPrefix)
      await m.espera('🎨')
      const png = await bufferFoto(conn, m, objetivo, !!mencionado, lol === 'toanime' ? 768 : 512)
      if (!png) return sinFoto(conn, m, objetivo, usedPrefix, command)
      const image = await lolhumanArchivo(efectosLol[lol], {}, { archivos: { img: comoArchivo(png) }, timeout: 90_000 })
      await conn.sendMessage(m.chat, { image }, { quoted: m })
    } catch (e) {
      console.error(`❌ ${command}:`, e.message)
      await m.reply(global.messages.error)
      return false
    }
    return
  }

  const foto = aliasFoto[cmd] || (efectosFoto[cmd] ? cmd : null)
  const conTexto = aliasTexto[cmd] || (efectosTexto[cmd] ? cmd : null)
  const who = m.pn(objetivo)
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
    const nombre = nombreDe(conn, m, who) || who.split('@')[0]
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
    const ruta = foto ? efectosFoto[foto] : efectosTexto[conTexto]
    const avatar = await linkFoto(conn, m, objetivo, !!mencionado)
    if (!avatar) return sinFoto(conn, m, objetivo, usedPrefix, command)
    const query = new URLSearchParams({ ...params, avatar })
    const image = await getBuffer(`${api}${ruta}?${query}`, { timeout: 45_000 })
    await conn.sendMessage(m.chat, { image }, { quoted: m })
  } catch (e) {
    console.error(`❌ ${command}:`, e.message)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = [
  ...Object.keys(efectosFoto), ...Object.keys(aliasFoto), ...Object.keys(efectosTexto), ...Object.keys(aliasTexto),
  ...Object.keys(efectosLol), ...Object.keys(aliasLol), 'logo', 'logos', 'filtro', 'filtros', 'edad', 'cachetada', 'slap'
]

handler.before = m => {
  if (!m.fromMe && esImagen(m)) guardarReciente(m)
}

export default handler
