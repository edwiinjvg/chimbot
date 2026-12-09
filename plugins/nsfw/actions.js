import { getTarget, tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { categorias, enviarCategoria, compartidos } from '../../lib/helpers/nsfw.js'

const accionesNsfw = [
[['fuck', 'follar', 'coger'], 'fuck'],
[['anal', 'culiar'], 'anal'],
[['blowjob', 'bj', 'mamada'], 'blowjob'],
[['sixnine', '69'], 'sixnine'],
[['cum', 'leche'], 'cum'],
[['grabboobs', 'agarrartetas'], 'grabboobs'],
[['spank', 'nalgada'], 'spank'],
[['suckboobs', 'chupartetas'], 'suckboobs'],
[['yuri', 'lesbianas', 'tijeras'], 'yuri2']
]

let handler = async (m, { conn, usedPrefix, command, user }) => {
const who = m.pn(getTarget(m, ''))

const categoria = compartidos.includes(command) && categorias()[command]
if (!who && categoria) {
if (!(await enviarCategoria(conn, m, categoria, user, usedPrefix, command))) return false
return
}

if (!who) {
await m.reply(`_Menciona a un usuario o responde a un mensaje para usar *${usedPrefix + command}*._`)
return false
}

const [, key] = accionesNsfw.find(([cmds]) => cmds.includes(command))
const elegido = elegirSinRepetir(`accion:${key}:${m.chat}`, leerDatos('game/actions-18', {})[key] ?? [])
const { texto, emoji } = typeof elegido === 'string' ? { texto: elegido } : elegido ?? {}
if (!texto) {
await m.reply('_No hay mensajes guardados para esta acción._')
return false
}
const caption = `_${texto.replaceAll('{a}', `*${tag(m.sender)}*`).replaceAll('{b}', `*${tag(who)}*`).replaceAll('¡*', '*¡')}_${emoji ? ` ${emoji}` : ''}`

const videoUrl = elegirSinRepetir(`video:${key}:${m.chat}`, leerDatos('nsfw/nsfw-actions', {})[key] ?? [])
if (!videoUrl) return m.reply(caption, { mentions: [m.sender, who] })

await conn.sendMessage(m.chat, {
video: { url: videoUrl },
gifPlayback: true,
caption,
mentions: [m.sender, who]
}, { quoted: m })
}

handler.command = accionesNsfw.flatMap(([cmds]) => cmds)
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
