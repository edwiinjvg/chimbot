import fs from 'fs'
import { fileURLToPath } from 'url'
import { leerDatos } from '../lib/simple.js'
import { getNeedExp } from '../lib/level.js'
import { caja } from '../lib/helpers/caja.js'
import { comandosMenu } from '../lib/helpers/nsfw.js'
import { precios } from '../lib/economia.js'

const banner = fileURLToPath(new URL('../storage/img/menu.jpg', import.meta.url))

const vocesTts = () => Object.values(global.plugins).find(x => Array.isArray(x.voces))?.voces || []

const secciones = {
perfiles: [' 👤 *「 PERFILES 」* 👤', [
'profile | .perfil', 'level | .nivel', 'reg', 'unreg', 'id', 'lid'
]],
grupos: [' 👥 *「 GRUPOS 」* 👥', [
'open | .abrir', 'close | .cerrar', 'admin | .promote', 'unadmin | .demote', 'ban | .kick', 'ruletarusa | .kickrandom',
'hidetag | .tag', 'delete | .del', 'fijar', 'desfijar', 'mute', 'unmute', 'warn', 'unwarn', 'warnlist',
'setname', 'setdesc', 'setpp', 'setwelcome', 'setbye', 'resetlink', 'link', 'on', 'off'
]],
economia: [' 💰 *「 ECONOMÍA 」* 💰', [
'balance | .bal', 'bank | .banco', 'transfer | .transferir', 'hourly', 'daily | .claim', 'weekly | .semanal', 'mine | .minar',
'mine2 | .minar2', 'mine3 | .minar3', 'rob | .robar', 'work | .trabajar', 'leaderboard | .lb'
]],
casino: [' 🎰 *「 CASINO 」* 🎰', [
'jackpot | .slot', 'raspadita', 'ruleta', 'dados', 'cf', 'ppt',
'cf *@user*', 'dados *@user*', 'ppt *@user*', 'elegir (ppt por privado)'
]],
juegos: [' 🎮 *「 JUEGOS 」* 🎮', [
'acertijo', 'cancion | .adivinalacancion', 'akinator | .aki', 'ttt (opciones)', 'ttt bot *[nivel]*', 'ttt *@user [apuesta]*', 'chiste', 'poema', 'frase', 'verdad *[@user]*', 'reto *[@user]*', 'vor *[@user]*',
'sorteo *<objeto>*', 'top *<texto>*', 'dox *[@user]*', 'meme', 'ppcouple', 'cr7', 'messi'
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
efectos: [' 🎨 *「 EFECTOS 」* 🎨', [
'simp *@user*', 'horny *@user*', 'wasted *@user*', 'carcel *@user*', 'passed *@user*', 'comunista *@user*',
'triggered *@user*', 'corazon', 'arcoiris', 'vidrio', 'byn', 'invertir', 'sepia', 'pixelar', 'borroso',
'tweet *<texto>*', 'ytcomment *<texto>*', 'oogway *<texto>*', 'estupido *<texto>*', 'mentiroso *[@user]*',
'toanime *@user*', 'zombie *@user*', 'deepfry *@user*', 'sebusca *@user*', 'rip *@user*', 'lapiz *@user*',
'cachetada *@user*', 'filtro *<nombre>*', 'logo *<estilo> <texto>*', 'meme *<arriba> | <abajo>*'
]],
logos: () => [' 🔠 *「 LOGOS 」* 🔠', Object.keys(leerDatos('logos', {})).map(l => `logo ${l} *<texto>*`)],
filtros: () => [' 🎞️ *「 FILTROS 」* 🎞️', leerDatos('filtros').map(f => `filtro ${f}`)],
stickers: [' 🧩 *「 STICKERS 」* 🧩', [
'sticker | .s', 'stickeraudio | .sa', 'ttp *<texto>*', 'attp *<texto>*', 'brat *<texto>*', 'qc *<texto>*', 'smeme *<arriba> | <abajo>*', 'toimg', 'tovideo', 'wm *<pack> | <autor>*', 'stickers *<búsqueda>*'
]],
herramientas: [' 🛠️ *「 HERRAMIENTAS 」* 🛠️', [
'ia *<pregunta>*', 'iavoz *<pregunta>*', 'simi *<texto>*', 'resumen | .quemeperdi', `crear *<descripción>* (💎 ${precios.iaImagen})`, 'tourl (responde a una imagen)', 'tomp3 (responde a un video o audio)', 'tts *[voz] <texto>*',
'quecancion (responde a un audio o video)', 'ssweb *<link>*', 'acortar *<link>*', 'qr *<texto>*'
]],
voces: () => [' 🎙️ *「 VOCES 」* 🎙️', vocesTts().map(v => `tts ${v} *<texto>*`)],
descargas: [` ⬇️ *「 DESCARGAS 」* (💎 ${precios.descarga})`, [
'apk *<nombre>*', 'fb *<link>*', 'ig *<link>*', 'igstory *<usuario>*', 'tiktok *<link>*', 'ttstory *<usuario>*', 'x *<link>*',
'pin *<link>*', 'soundcloud *<texto o link>*', 'mediafire *<link>*', 'play *<texto>*', `play2 *<texto>* (💎 ${precios.videoYoutube})`, 'spotify *<canción o link>*'
]],
buscadores: [' 🔎 *「 BUSCADORES 」* 🔎', [
'letra *<canción>*', 'wiki *<tema>*', 'google *<texto>*', 'clima *<ciudad>*',
'anime *<nombre>*', 'personaje *<nombre>*', 'stalk *<red> <usuario>*', 'imagen *<texto>*', 'pinterest | .pin *<texto>*', 'yts | .ytsearch *<texto>*', `yts *<número>* (audio, 💎 ${precios.descarga})`, `yts2 *<número>* (video, 💎 ${precios.videoYoutube})`
]],
contacto: [' 📬 *「 CONTACTO 」* 📬', [
'report | .reportar *<mensaje>*', 'sugerencia | .sugerir *<mensaje>*'
]]
}

const seccionNsfw = [' 🔞 *「 ACCIONES +18 」* 🔞', [
'fuck *@user*', 'anal *@user*', 'blowjob *@user*', 'sixnine *@user*', 'cum *@user*',
'grabboobs *@user*', 'spank *@user*', 'suckboobs *@user*', 'yuri *@user*'
]]
const seccionesFotos = () => {
const precio = `💎 ${precios.nsfw}`
return [
[` 🔞 *「 HENTAI 」* (${precio})`, comandosMenu('hentai')],
[` 🔞 *「 NSFW 」* (${precio})`, comandosMenu('nsfw')]
].filter(([, cmds]) => cmds.length)
}
const seccionesMas18 = () => [seccionNsfw, ...seccionesFotos()]

const menus = [
{ nombre: 'economia', emoji: '💰', partes: ['perfiles', 'economia'], alias: ['perfil', 'perfiles', 'nivel', 'rpg'] },
{ nombre: 'grupos', emoji: '👥', partes: ['grupos'], alias: ['grupo', 'admin', 'admins'] },
{ nombre: 'juegos', emoji: '🎮', partes: ['juegos', 'casino'], alias: ['juego', 'casino'] },
{ nombre: 'social', emoji: '💕', partes: ['parejas', 'acciones', 'porcentajes'], alias: ['pareja', 'parejas', 'acciones', 'porcentajes'] },
{ nombre: 'efectos', emoji: '🎨', partes: ['efectos', 'logos', 'filtros'], alias: ['efecto', 'logo', 'logos', 'filtro', 'filtros'] },
{ nombre: 'stickers', emoji: '🧩', partes: ['stickers'], alias: ['sticker'] },
{ nombre: 'herramientas', emoji: '🛠️', partes: ['herramientas', 'voces'], alias: ['herramienta', 'ia', 'tts', 'voz', 'voces'] },
{ nombre: 'descargas', emoji: '⬇️', partes: ['descargas'], alias: ['descarga', 'descargar'] },
{ nombre: 'buscadores', emoji: '🔎', partes: ['buscadores'], alias: ['buscador', 'buscar'] },
{ nombre: '+18', emoji: '🔞', nsfw: true, alias: ['18', 'nsfw', 'hentai'] },
{ nombre: 'todo', emoji: '📜', alias: ['todos', 'completo'] }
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

const balance = caja('  📊 *「 BALANCE 」* 📊', [
`  _Usuario: *${user.name || m.pushName || 'Sin registrar'}*_ 👤`,
`  _Monedas: *${user.coins}*_ 🪙`,
`  _Diamantes: *${user.diamonds}*_ 💎`,
`  _Exp: *${user.exp}/${getNeedExp(user.level)}*_ ✨`,
`  _Nivel: *${user.level}*_ 📈`,
`  _Rol: *${user.role}*_ 🏷️`
])

const seccion = ([titulo, cmds]) => caja(titulo, cmds.map(c => ` _${p}${c.replaceAll(' | .', ` | ${p}`)}_`))
const lista = caja(' 📋 *「 MENÚS 」* 📋', menus.filter(x => !x.nsfw || chat.nsfw).map(x => ` _${p}menu ${x.nombre}_ ${x.emoji}`))
const cajas = menu ? seccionesDe(menu, chat).map(seccion) : [lista, seccion(secciones.contacto)]

const caption = [inicio, balance, ...cajas].join('\n\n')

if (fs.existsSync(banner)) {
return conn.sendMessage(m.chat, { image: fs.readFileSync(banner), caption, mentions: [m.sender] }, { quoted: m })
}
return m.reply(caption, { mentions: [m.sender] })
}

handler.command = /^(menu|help|ayuda|comandos)$/i

export default handler