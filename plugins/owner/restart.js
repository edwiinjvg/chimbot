import { spawn } from 'child_process'
import { saveDatabase } from '../../lib/database.js'

let handler = async (m) => {
  const enviado = await m.reply('_Reiniciando el bot..._ 🔄')
  if (enviado?.key) {
    global.db.data.reinicio = { chat: m.chat, key: enviado.key, hora: Date.now() }
    saveDatabase()
  }

  setTimeout(() => {
    if (process.env.pm_id === undefined) {
      spawn(process.argv[0], process.argv.slice(1), { cwd: process.cwd(), stdio: 'inherit' })
    }
    process.exit(0)
  }, 3000)
}

handler.command = ['restart', 'reiniciar']
handler.owner = true

export default handler
