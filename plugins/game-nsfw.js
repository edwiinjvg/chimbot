import { getTarget, tag } from '../lib/simple.js'
import { leerDatos } from '../lib/helpers/data.js'
import { categorias, enviarCategoria, compartidos } from '../lib/helpers/nsfw.js'

// +18: solo se usa en grupos con "nsfw" activado (.on nsfw) y por usuarios registrados con 18 años o más.
// comando(s) -> [clave en storage/data/acciones-nsfw.json, texto]
const accionesNsfw = [
  [['fuck', 'follar', 'coger'], 'fuck', (a, b) => `_*${a}* se cogió bien duro a *${b}*_ 🥵`],
  [['anal', 'culiar'], 'anal', (a, b) => `_*${a}* le partió el culo a *${b}*_ 🍑`],
  [['blowjob', 'bj', 'mamada'], 'blowjob', (a, b) => `_*${a}* le chupó la verga a *${b}*_ 🍆`],
  [['sixnine', '69'], 'sixnine', (a, b) => `_*${a}* le está haciendo un 69 a *${b}*_ 🥵`],
  [['cum', 'leche'], 'cum', (a, b) => `_*${a}* dejó todo lleno de leche a *${b}*_ 🥛`],
  [['grabboobs', 'agarrartetas'], 'grabboobs', (a, b) => `_*${a}* le agarró las tetas a *${b}*_ 🍒`],
  [['spank', 'nalgada'], 'spank', (a, b) => `_*${a}* le dió una nalgada a *${b}*_ 👋`],
  [['suckboobs', 'chupartetas'], 'suckboobs', (a, b) => `_*${a}* le chupó las tetas a *${b}*_ 👅`],
  [['yuri', 'lesbianas', 'tijeras'], 'yuri2', (a, b) => `_*${a}* hizo tijeras con *${b}*_ 🥵`]
]

let handler = async (m, { conn, usedPrefix, command, user }) => {
  // El registro lo revisa el handler (handler.registered); la edad no tiene mensaje en config.js
  if (user.age < 18) {
    await m.reply('_Este contenido es solo para mayores de 18 años._')
    return false
  }

  const who = m.pn(getTarget(m, ''))

  // .yuri, .lesbianas y .cum sin mencionar a nadie: se manda una foto de esa categoría (lib/helpers/nsfw.js)
  const categoria = compartidos.includes(command) && categorias()[command]
  if (!who && categoria) {
    if (!(await enviarCategoria(conn, m, categoria, user, usedPrefix))) return false
    return
  }

  if (!who) {
    await m.reply(`_Menciona a un usuario o responde a un mensaje para usar *${usedPrefix + command}*._`)
    return false
  }

  const [, key, texto] = accionesNsfw.find(([cmds]) => cmds.includes(command))
  const caption = texto(tag(m.sender), tag(who))

  // Los videos están en storage/data/acciones-nsfw.json (se pueden editar sin reiniciar).
  // La opción "gifs" (.on/.off gifs) no afecta a estas acciones: solo a las apuestas.
  const videos = leerDatos('acciones-nsfw', {})[key] ?? []
  if (!videos.length) return m.reply(caption, { mentions: [m.sender, who] }) // sin videos en el JSON: solo el texto
  const videoUrl = videos[Math.floor(Math.random() * videos.length)]

  await conn.sendMessage(m.chat, {
    video: { url: videoUrl },
    gifPlayback: true,
    caption,
    mentions: [m.sender, who]
  }, { quoted: m })
}

handler.help = accionesNsfw.map(([cmds]) => `${cmds[0]} @user`)
handler.tags = ['nsfw']
handler.command = accionesNsfw.flatMap(([cmds]) => cmds)
handler.group = true
handler.nsfw = true
handler.registered = true

export default handler
