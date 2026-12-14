import { categorias, enviarCategoria } from '../../lib/helpers/nsfw.js'

let handler = async (m, { conn, command, user, usedPrefix }) => {
  const archivo = categorias()[command.toLowerCase()]
  if (!archivo) return false
  if (!(await enviarCategoria(conn, m, archivo, user, usedPrefix, command))) return false
}

handler.command = Object.keys(categorias())
handler.nsfw = true
handler.registered = true
handler.adult = true

export default handler
