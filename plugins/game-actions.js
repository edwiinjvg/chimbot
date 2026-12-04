import path from 'path'
import { fileURLToPath } from 'url'
import { getTarget, tag, leerDatos, elegirSinRepetir } from '../lib/simple.js'

const mediaPath = fileURLToPath(new URL('../storage/actions/', import.meta.url))

const acciones = [
{
key: 'abrazar',
cmds: ['abrazar', 'abrazo', 'abrazos', 'hug'],
file: 'hug-darker-than-black.mp4'
},
{
key: 'besar',
cmds: ['besar', 'besa', 'beso', 'kiss'],
file: 'kiss.mp4'
},
{
key: 'bofetada',
cmds: ['bofetada', 'bofetear', 'bofetadas'],
file: 'slap-jjk.mp4'
},
{
key: 'golpear',
cmds: ['golpear', 'golpe', 'puñetazo', 'puñetazazo', 'puño'],
file: 'some-guy-getting-punch-anime-punching-some-guy-anime.mp4'
},
{
key: 'luchar',
cmds: ['luchar', 'pelea', 'pelear'],
file: 'sung-jin-woo-jinwoo.mp4'
},
{
key: 'matar',
cmds: ['matar', 'mata', 'kill'],
file: 'yumeko-mirai-nikki.mp4'
}
]

let handler = async (m, { conn, usedPrefix, command }) => {
const who = m.pn(getTarget(m, ''))

if (!who) {
await m.reply(`_Menciona a un usuario o responde a un mensaje para utilizar *${usedPrefix + command}*._`)
return false
}

const action = acciones.find(a => a.cmds.includes(command))
const elegido = elegirSinRepetir(`accion:${action.key}:${m.chat}`, leerDatos('mensajes-acciones', {})[action.key] ?? [])
const { texto, emoji } = typeof elegido === 'string' ? { texto: elegido } : elegido ?? {}
if (!texto) {
await m.reply('_No hay mensajes guardados para esta acción._')
return false
}
const frase = texto.replaceAll('{a}', `*${tag(m.sender)}*`).replaceAll('{b}', `*${tag(who)}*`).replaceAll('¡*', '*¡')

await conn.sendMessage(m.chat, {
video: { url: path.join(mediaPath, action.file) },
caption: `_${frase}_${emoji ? ` ${emoji}` : ''}`,
gifPlayback: true,
mentions: [m.sender, who]
}, { quoted: m })
}

handler.command = acciones.flatMap(a => a.cmds)
handler.group = true

export default handler
