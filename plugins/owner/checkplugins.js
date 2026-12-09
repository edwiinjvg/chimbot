import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const pluginsPath = fileURLToPath(new URL('../', import.meta.url))

const listar = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const ruta = path.join(dir, e.name)
  if (e.isDirectory()) return listar(ruta)
  return e.name.endsWith('.js') ? [ruta] : []
})

let handler = async (m) => {
  const files = listar(pluginsPath).map(f => path.relative(pluginsPath, f).replace(/\\/g, '/'))
  const report = []

  for (const file of files) {
    try {
      await import(`${pathToFileURL(path.join(pluginsPath, file)).href}?check=${Date.now()}`)
      report.push(`✅ ${file} → Sin errores`)
    } catch (err) {
      report.push(`❌ ${file} → ${err.message}`)
    }
  }

  m.reply(`📋 *Revisión de plugins:*\n\n${report.join('\n')}`)
}

handler.command = /^checkplugins$/i
handler.owner = true

export default handler
