import { getTarget, tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'

let handler = async (m, { conn, text, command }) => {
  let tipo = ['truth', 'verdad'].includes(command) ? 'verdad' : ['dare', 'reto'].includes(command) ? 'reto' : null
  if (!tipo) tipo = Math.random() < 0.5 ? 'verdad' : 'reto'

  const datos = leerDatos('game/vor', { verdades: [], retos: [] })
  const lista = tipo === 'verdad' ? datos.verdades : datos.retos
  const pregunta = elegirSinRepetir(`${tipo}:${m.chat}`, lista ?? [])
  if (!pregunta) return m.reply('_No hay verdades ni retos guardados._')

  const elegido = m.pn(getTarget(m, text))
  if (elegido && elegido !== m.sender) {
    return conn.sendMessage(m.chat, { text: `_${pregunta} *${tag(elegido)}*._`, mentions: [elegido] }, { quoted: m })
  }
  return m.reply(`_${pregunta}_`)
}

handler.command = ['truth', 'verdad', 'dare', 'reto', 'tod', 'vor', 'truthordare', 'verdadoreto']

export default handler