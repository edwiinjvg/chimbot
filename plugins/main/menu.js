import fs from 'fs'
import { fileURLToPath } from 'url'
import { leerDatos } from '../../lib/simple.js'
import { getNeedExp } from '../../lib/level.js'
import { caja } from '../../lib/helpers/caja.js'
import { comandosMenu } from '../../lib/helpers/nsfw.js'
import { precios } from '../../lib/economy.js'

const carpetaImg = new URL('../../media/menus/', import.meta.url)
const archivoBanner = { economia: 'eco', grupos: 'group', juegos: 'game', efectos: 'effects', stickers: 'sticker', herramientas: 'tools', descargas: 'downloader', buscadores: 'search', '+18': '18' }
const bannerDe = menu => {
const propio = archivoBanner[menu?.nombre] && fileURLToPath(new URL(`menu-${archivoBanner[menu.nombre]}.jpg`, carpetaImg))
return propio && fs.existsSync(propio) ? propio : fileURLToPath(new URL('menu.jpg', carpetaImg))
}

const vocesTts = () => Object.values(global.plugins).find(x => Array.isArray(x.voces))?.voces || []

const secciones = {
contacto: [' 📬 *「 CONTACTO 」* 📬', [
'report *<mensaje>*', 'suggest *<mensaje>*'
]],
perfiles: [' 👤 *「 PERFILES 」* 👤', [
'profile', 'level', 'reg', 'unreg', 'id', 'lid'
]],
grupos: [' 👥 *「 GRUPOS 」* 👥', [
'open', 'close', 'admin', 'unadmin', 'ban', 'hidetag', 'delete', 'ruletarusa', 'fijar', 'desfijar', 'mute', 'unmute',
'warn', 'unwarn', 'warnlist', 'setname', 'setdesc', 'setpp', 'setwelcome', 'setbye', 'resetlink', 'link', 'join *<link>*', 'on', 'off'
]],
economia: [' 💰 *「 ECONOMÍA 」* 💰', [
'balance', 'bank', 'transfer', 'hourly', 'daily', 'weekly', 'mine', 'mine2', 'mine3', 'rob', 'work', 'leaderboard'
]],
casino: [' 🎰 *「 CASINO 」* 🎰', [
'slot', 'raspadita', 'ruleta', 'dados', 'cf', 'ppt', 'cf *@user*', 'dados *@user*', 'ppt *@user*'
]],
juegos: [' 🎮 *「 JUEGOS 」* 🎮', [
'acertijo', 'trivia', 'impostor', 'cancion', 'pelicula', 'bandera', 'mates (opciones)', 'ahorcado (opciones)', 'akinator', 'ttt (opciones)', 'verdad *@user*', 'reto *@user*', 'vor *@user*', 'chiste', 'poema', 'frase',
'sorteo *<objeto>*', 'top *<texto>*', 'dox *@user*', 'meme', 'ppcouple', 'cr7', 'messi'
]],
porcentajes: [' 📊 *「 PORCENTAJES 」* 📊', [
'gay', 'lesbiana', 'imbecil', 'gilipollas', 'ship *@user*'
]],
parejas: [' 💕 *「 PAREJAS 」* 💕', [
'pareja', 'aceptar', 'rechazar', 'terminar', 'mipareja', 'parejas (lista)'
]],
acciones: [' 🫂 *「 ACCIONES 」* 🫂', [
'abrazar *@user*', 'besar *@user*', 'bofetada *@user*', 'golpear *@user*', 'luchar *@user*', 'matar *@user*'
]],
stickers: [' 🧩 *「 STICKERS 」* 🧩', [
'sticker | s', 'stickeraudio | sa', 'ttp *<texto>*', 'attp *<texto>*', 'brat *<texto>*', 'qc *<texto>*',
'smeme *<arriba> | <abajo>*', 'wm *<pack> | <autor>*', 'stickers *<búsqueda>*'
]],
herramientas: [' 🛠️ *「 HERRAMIENTAS 」* 🛠️', [
'ia *<pregunta>*', 'iavoz *<pregunta>*', 'crear *<descripción>*', 'simi *<texto>*', 'resumen', 'tourl', 'toimg', 'tomp3', 'tomp4',
'shazam', 'acortar *<link>*', 'qr *<texto>*', 'ssweb *<link>*', 'tts *<voz> <texto>*'
]],
descargas: [` ⬇️ *「 DESCARGAS 」* ⬇️ (💎 ${precios.descarga})`, [
'apk *<nombre>*', 'fb *<link>*', 'ig *<link>*', 'tiktok *<link>*', 'x *<link>*', 'pin *<link>*', 'igstory *<usuario>*', 'ttstory *<usuario>*',
'play *<texto>*', `play2 *<texto>* (💎 ${precios.videoYoutube})`, 'spotify *<texto o link>*', 'soundcloud *<texto o link>*', 'mediafire *<link>*'
]],
buscadores: [' 🔎 *「 BUSCADORES 」* 🔎', [
'letra *<canción>*', 'wiki *<texto>*', 'google *<texto>*', 'clima *<ciudad>*', 'imagen *<texto>*', 'pin *<texto>*', 'ytsearch *<texto>*',
'anime *<nombre>*', 'personaje *<nombre>*', 'stalk *<red> <usuario>*'
]],
voces: () => [' 🎙️ *「 VOCES 」* 🎙️', vocesTts().map(v => `tts ${v} *<texto>*`)],
efectos: [' 🎨 *「 EFECTOS 」* 🎨', [
'simp *@user*', 'horny *@user*', 'wasted *@user*', 'carcel *@user*', 'passed *@user*', 'comunista *@user*', 'triggered *@user*',
'mentiroso *@user*', 'toanime *@user*', 'zombie *@user*', 'deepfry *@user*', 'sebusca *@user*', 'rip *@user*', 'lapiz *@user*', 'cachetada *@user*',
'tweet *<texto>*', 'ytcomment *<texto>*', 'oogway *<texto>*', 'estupido *<texto>*',
'corazon', 'arcoiris', 'vidrio', 'byn', 'invertir', 'sepia', 'pixelar', 'borroso',
'filtro *<nombre>*', 'logo *<estilo> <texto>*', 'meme *<arriba> | <abajo>*'
]],
audios: () => [' 🎧 *「 AUDIOS 」* 🎧', (Object.values(global.plugins).find(x => Array.isArray(x.efectos))?.efectos || [])],
anime: () => [' 🌸 *「 ANIME 」* 🌸', Object.entries(leerDatos('random/anime', {})).filter(([, p]) => p?.imagenes?.length).map(([c]) => c)],
logos: () => [' 🔠 *「 LOGOS 」* 🔠', Object.keys(leerDatos('effects/logos', {})).map(l => `logo ${l} *<texto>*`)],
filtros: () => [' 🎞️ *「 FILTROS 」* 🎞️', leerDatos('effects/filters').map(f => `filtro ${f}`)]
}

const seccionNsfw = [' 🔞 *「 ACCIONES +18 」* 🔞', [
'fuck *@user*', 'anal *@user*', 'blowjob *@user*', 'sixnine *@user*', 'cum *@user*',
'grabboobs *@user*', 'spank *@user*', 'suckboobs *@user*', 'yuri *@user*'
]]
const seccionesFotos = () => {
const precio = `💎 ${precios.nsfw}`
return [
[` 🔞 *「 HENTAI 」* 🔞 (${precio})`, comandosMenu('hentai')],
[` 🔞 *「 NSFW 」* 🔞 (${precio})`, comandosMenu('nsfw')]
].filter(([, cmds]) => cmds.length)
}
const seccionesMas18 = () => [seccionNsfw, ...seccionesFotos()]

const menus = [
{ nombre: 'economia', emoji: '💰', partes: ['perfiles', 'economia'], alias: ['perfil', 'perfiles', 'nivel', 'rpg'] },
{ nombre: 'grupos', emoji: '👥', partes: ['grupos'], alias: ['grupo', 'admin', 'admins'] },
{ nombre: 'juegos', emoji: '🎮', partes: ['juegos', 'casino', 'parejas', 'acciones', 'porcentajes'], alias: ['juego', 'casino', 'social', 'pareja', 'parejas', 'acciones', 'porcentajes'] },
{ nombre: 'efectos', emoji: '🎨', partes: ['efectos', 'audios', 'logos', 'filtros'], alias: ['efecto', 'logo', 'logos', 'filtro', 'filtros', 'audio', 'audios'] },
{ nombre: 'anime', emoji: '🌸', partes: ['anime'], alias: ['animes', 'personajes', 'waifu', 'waifus'] },
{ nombre: 'stickers', emoji: '🧩', partes: ['stickers'], alias: ['sticker'] },
{ nombre: 'herramientas', emoji: '🛠️', partes: ['herramientas', 'voces'], alias: ['herramienta', 'ia', 'tts', 'voz', 'voces'] },
{ nombre: 'descargas', emoji: '⬇️', partes: ['descargas'], alias: ['descarga', 'descargar'] },
{ nombre: 'buscadores', emoji: '🔎', partes: ['buscadores'], alias: ['buscador', 'buscar'] },
{ nombre: '+18', emoji: '🔞', nsfw: true, alias: ['18', 'nsfw', 'hentai'] },
{ nombre: 'todo', emoji: '📜', balance: true, alias: ['todos', 'completo'] }
]

const sinTildes = t => t.normalize('NFD').replace(/\p{M}/gu, '')

const seccionDe = k => typeof secciones[k] === 'function' ? secciones[k]() : secciones[k]

const seccionesDe = (menu, chat) => {
if (menu.nsfw) return seccionesMas18()
if (menu.partes) return menu.partes.map(seccionDe).filter(([, cmds]) => cmds.length)
return [...Object.keys(secciones).map(seccionDe), ...(chat.nsfw ? seccionesMas18() : [])].filter(([, cmds]) => cmds.length)
}

const saludo = () => {
const h = new Date().getHours()
if (h < 6) return '_Ten una linda noche_ 🌙'
if (h < 12) return '_Ten una linda mañana_ 🌅'
if (h < 19) return '_Ten una linda tarde_ 🌇'
return '_Ten una linda noche_ 🌃'
}

const uptime = () => {
const s = Math.floor(process.uptime())
return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':')
}

const ownerName = () => [].concat(global.config.owner)[0]?.name ?? 'Owner'

let handler = async (m, { conn, usedPrefix, user, chat, text }) => {
const p = usedPrefix
const pedido = sinTildes(text.split(/\s+/)[0].toLowerCase())
const menu = menus.find(x => x.nombre === pedido || x.alias.includes(pedido))

if (menu?.nsfw && !chat.nsfw) {
await m.reply(global.messages.nsfw)
return false
}

const inicio = caja(null, [
` _¡Hola, @${m.sender.split('@')[0]}! soy *${global.config.bot.name}*._`,
` ${saludo()}`,
` _Owner: ${ownerName()}_ 👑`,
` _Version: ${global.config.bot.version}_ ⚙️`,
` _Prefijo: ${p}_ 📎`,
` _Uptime: ${uptime()}_ ⏳`
])

const seccion = ([titulo, cmds]) => caja(titulo, cmds.map(c => ` _${p}${c}_`))
const lista = caja(' 📋 *「 MENÚS 」* 📋', menus.filter(x => (!x.nsfw || chat.nsfw) && (!x.partes || seccionesDe(x, chat).length)).map(x => ` _${p}menu ${x.nombre}_ ${x.emoji}`))
const cajas = menu ? seccionesDe(menu, chat).map(seccion) : [lista, seccion(secciones.contacto)]

if (menu?.balance) {
cajas.unshift(caja('  📊 *「 BALANCE 」* 📊', [
`  _Usuario: *${user.name || m.pushName || 'Sin registrar'}*_ 👤`,
`  _Monedas: *${user.coins}*_ 🪙`,
`  _Diamantes: *${user.diamonds}*_ 💎`,
`  _Exp: *${user.exp}/${getNeedExp(user.level)}*_ ✨`,
`  _Nivel: *${user.level}*_ 📈`,
`  _Rol: *${user.role}*_ 🏷️`
]))
}

const caption = [inicio, ...cajas].join('\n\n')
const banner = bannerDe(menu)

if (fs.existsSync(banner)) {
return conn.sendMessage(m.chat, { image: fs.readFileSync(banner), caption, mentions: [m.sender] }, { quoted: m })
}
return m.reply(caption, { mentions: [m.sender] })
}

handler.command = /^(menu|help|ayuda|comandos)$/i

export default handler