import { categorias, enviarCategoria, compartidos } from '../../lib/helpers/nsfw.js'

let handler = async (m, { conn, command, user, usedPrefix }) => {
  const archivo = categorias()[command.toLowerCase()]
  if (!archivo) return false
  if (!(await enviarCategoria(conn, m, archivo, user, usedPrefix, command))) return false
}

handler.command = Object.keys(categorias()).filter(c => !compartidos.includes(c))
handler.group = true
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
