import { elegir } from '../lib/pvp.js'

// Retos entre jugadores: se crean con .cf, .dado y .ppt mencionando a alguien (ver casino-apuestas.js).
// Se aceptan con .aceptar y se rechazan con .rechazar: esos comandos los atiende game-pareja.js,
// que le pasa el turno a lib/pvp.js cuando el usuario tiene un reto pendiente en vez de una propuesta de pareja.
// Aquí solo queda .elegir, que se escribe por privado en piedra, papel o tijera.
let handler = async (m, { conn, args, usedPrefix }) => elegir(conn, m, args[0], usedPrefix)

handler.help = ['cf @user <cara|sello> <cantidad>', 'dado @user <cantidad>', 'ppt @user <cantidad>', 'elegir <piedra|papel|tijera>']
handler.tags = ['economia']
handler.command = ['elegir']
handler.registered = true
handler.allowPrivate = true // .elegir se escribe por privado, aunque el bot tenga antiprivate
handler.exp = 0

export default handler