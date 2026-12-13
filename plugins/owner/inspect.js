import { mensajeGuardado } from '../../lib/events/antidelete.js'

function resumir(v, nivel = 0) {
  if (v == null || nivel > 8) return undefined
  if (v instanceof Uint8Array) return `<${v.length} bytes>`
  if (typeof v === 'object' && typeof v.low === 'number' && typeof v.high === 'number') return String(v.toString())
  if (typeof v === 'string') return v.length > 60 ? v.slice(0, 60) + '…' : v
  if (typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(x => resumir(x, nivel + 1))
  const out = {}
  for (const [k, x] of Object.entries(v)) {
    const r = resumir(x, nivel + 1)
    if (r !== undefined && !(typeof r === 'object' && !Array.isArray(r) && !Object.keys(r).length)) out[k] = r
  }
  return out
}

let handler = async (m) => {
  if (!m.quoted) return m.reply('_Responde al mensaje que quieres inspeccionar._ 🔍')
  const guardado = mensajeGuardado(m.quoted.key.id)
  const mensaje = guardado?.message || m.quoted.message
  const texto = JSON.stringify(resumir(mensaje), null, 1)
  await m.reply(`- _Origen: ${guardado ? 'mensaje original' : 'copia citada'}_ 🔍\n\`\`\`${texto.slice(0, 6000)}\`\`\``)
}

handler.command = ['inspeccionar', 'inspect']
handler.owner = true

export default handler
