import { execSync } from 'child_process'

// Trae lo último de GitHub (git pull). ⏳ mientras tanto y al terminar ✅ / ❌ (lo pone el handler).
let handler = async (m) => {
  await m.espera()
  try {
    const stdout = execSync('git pull', { cwd: process.cwd() })
    await m.reply(stdout.toString())
  } catch (e) {
    await m.reply(`No pude actualizar (¿esta carpeta es un repositorio de git?):\n\n${e.message}`)
    return false
  }
}

handler.command = ['update', 'actualizar', 'fix', 'fixed']
handler.owner = true

export default handler
