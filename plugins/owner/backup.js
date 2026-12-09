import fs from 'fs'
import path from 'path'
import { respaldar } from '../../lib/database.js'
import { mandarAlOwner } from '../../lib/simple.js'

let handler = async (m, { conn }) => {
  const ruta = respaldar('manual')
  if (!ruta) return m.reply('_No pude hacer el respaldo, revisa la consola del bot._ ⚠️')

  const { users = {}, chats = {} } = global.db.data
  const enviado = await mandarAlOwner(conn, {
    document: fs.readFileSync(ruta),
    fileName: path.basename(ruta),
    mimetype: 'application/json',
    caption: [
      `- _Respaldo de la base de datos: *${Object.keys(users).length}* usuarios y *${Object.keys(chats).length}* chats._ 💾`,
      '- _Para restaurarlo, apaga el bot, cámbiale el nombre a *database.json* y ponlo en *lib/database/*._'
    ].join('\n')
  })
  if (!enviado) return m.reply('_No pude mandarte el respaldo por privado._ ⚠️')
  if (m.isGroup) return m.reply('_Te mandé el respaldo por privado._ 💾')
}

handler.command = ['respaldo', 'backup']
handler.owner = true
handler.allowPrivate = true
handler.exp = 0

export default handler
