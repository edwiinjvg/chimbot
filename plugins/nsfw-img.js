import { categorias, enviarCategoria, compartidos } from '../lib/helpers/nsfw.js'

// +18: un comando por cada archivo de storage/data/nsfw/ (.booty, .tetas, .ass, ...). Ver lib/helpers/nsfw.js.
// Cada foto cuesta diamantes (economia.fotoNsfw en lib/economia.js).

let handler = async (m, { conn, command, user, usedPrefix }) => {
  const archivo = categorias()[command.toLowerCase()]
  if (!archivo) return false
  if (!(await enviarCategoria(conn, m, archivo, user, usedPrefix))) return false
}

handler.command = Object.keys(categorias()).filter(c => !compartidos.includes(c))
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
