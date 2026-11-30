import { resetDatabase } from '../lib/database.js'

// Borra toda la base de datos; pide confirmación con .resetdb confirmar
let handler = async (m, { args, usedPrefix, command }) => {
  if ((args[0] || '').toLowerCase() !== 'confirmar') {
    return m.reply([
      '- _Esto borra *toda* la memoria del bot: usuarios, registros, monedas, niveles, advertencias y la configuración de cada grupo._ ⚠️',
      `- _Para confirmar usa *${usedPrefix + command} confirmar*._`
    ].join('\n'))
  }

  const usuarios = Object.keys(global.db.data.users || {}).length
  const grupos = Object.keys(global.db.data.chats || {}).length
  resetDatabase()

  return m.reply([
    `- _Base de datos reiniciada: se borraron *${usuarios}* usuarios y *${grupos}* chats._ 🗑️`,
    '- _Quedó una copia en *lib/database/database-respaldo.json* por si la necesitas._'
  ].join('\n'))
}

handler.command = ['resetdb', 'borrardb']
handler.owner = true
handler.allowPrivate = true
handler.exp = 0

export default handler
