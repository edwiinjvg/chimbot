import { spawn } from 'child_process'

let handler = async (m) => {
  await m.reply('「❀」 Reiniciando El Bot....')

  setTimeout(() => {
    // Con pm2 basta con salir: él lo vuelve a levantar
    if (process.env.pm_id === undefined) {
      spawn(process.argv[0], process.argv.slice(1), { cwd: process.cwd(), stdio: 'inherit' })
    }
    process.exit(0)
  }, 3000)
}

handler.help = ['restart']
handler.tags = ['owner']
handler.command = ['rei', 'restart']
handler.owner = true

export default handler
