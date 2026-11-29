import { execSync } from 'child_process'

let handler = async (m) => {
  await m.react('⌛')
  try {
    const stdout = execSync('git pull', { cwd: process.cwd() })
    await m.reply(stdout.toString())
    await m.react('✅')
  } catch (e) {
    await m.react('❌')
    await m.reply(`No pude actualizar (¿esta carpeta es un repositorio de git?):\n\n${e.message}`)
  }
}

handler.help = ['update']
handler.tags = ['owner']
handler.command = ['update', 'actualizar', 'fix', 'fixed']
handler.owner = true

export default handler
