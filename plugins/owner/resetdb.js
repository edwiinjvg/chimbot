import path from 'path'
import { resetDatabase, respaldar } from '../../lib/database.js'

let handler = async (m, { args, usedPrefix, command }) => {
  if ((args[0] || '').toLowerCase() !== 'confirmar') {
    return m.reply([
      '- _Esto borra *toda* la memoria del bot: usuarios, registros, monedas, niveles, advertencias y la configuración de cada grupo._ ⚠️',
      '- _Antes de borrar guardaré una copia por si acaso._ 💾',
      `- _Escribe *${usedPrefix + command} confirmar* si estás seguro._`
    ].join('\n'))
  }

  const usuarios = Object.keys(global.db.data.users || {}).length
  const grupos = Object.keys(global.db.data.chats || {}).length
  const copia = respaldar('resetdb')
  if (!copia) return m.reply('_No pude guardar una copia de la base de datos, así que no borré nada._ ⚠️')
  resetDatabase()

  return m.reply([
    `- _Base de datos reiniciada: se borraron *${usuarios}* usuarios y *${grupos}* chats._ 🗑️`,
    `- _Si fue un error, la copia quedó en *lib/database/respaldos/${path.basename(copia)}*._ 💾`
  ].join('\n'))
}

handler.command = ['resetdb', 'borrardb']
handler.owner = true
handler.allowPrivate = true
handler.exp = 0

export default handler
