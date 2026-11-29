import { categorias, enviarCategoria, compartidos } from '../lib/helpers/nsfw.js'

// +18: un comando por cada archivo de storage/data/nsfw/ (.booty, .tetas, .ass, ...). Ver lib/helpers/nsfw.js.
// Solo en grupos con .on nsfw y para registrados con 18 años o más.
// Cada foto cuesta diamantes (economia.fotoNsfw en lib/economia.js).
// .yuri, .lesbianas y .cum los atiende game-nsfw.js (con @usuario es la acción, sin mención la foto).

let handler = async (m, { conn, command, user, usedPrefix }) => {
  // El registro lo revisa el handler (handler.registered); la edad no tiene mensaje en config.js
  if (user.age < 18) {
    await m.reply('_Este contenido es solo para mayores de 18 años._')
    return false
  }

  const archivo = categorias()[command.toLowerCase()]
  if (!archivo) return false
  if (!(await enviarCategoria(conn, m, archivo, user, usedPrefix))) return false
}

handler.help = Object.keys(categorias())
handler.tags = ['nsfw']
handler.command = Object.keys(categorias()).filter(c => !compartidos.includes(c))
handler.group = true
handler.nsfw = true
handler.registered = true

export default handler
