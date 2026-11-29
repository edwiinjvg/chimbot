import { getTarget, tag } from '../lib/simple.js'
import { leerDatos, elegirSinRepetir } from '../lib/helpers/data.js'

// Las verdades y los retos están en storage/data/verdadreto.json
let handler = async (m, { conn, text, command }) => {
  // .vor / .verdadoreto: el bot elige si es verdad o reto
  let tipo = command === 'verdad' ? 'verdad' : command === 'reto' ? 'reto' : null
  if (!tipo) tipo = Math.random() < 0.5 ? 'verdad' : 'reto'

  const datos = leerDatos('verdadreto', { verdades: [], retos: [] })
  const lista = tipo === 'verdad' ? datos.verdades : datos.retos
  const pregunta = elegirSinRepetir(`${tipo}:${m.chat}`, lista ?? [])
  if (!pregunta) return m.reply('_No hay verdades ni retos guardados._')

  // Si mencionas (o respondes) a alguien, se le manda a esa persona y solo se la menciona a ella
  const elegido = m.pn(getTarget(m, text))
  if (elegido && elegido !== m.sender) {
    return conn.sendMessage(m.chat, { text: `_${pregunta} *${tag(elegido)}*._`, mentions: [elegido] }, { quoted: m })
  }
  return m.reply(`_${pregunta}_`)
}

handler.help = ['verdad [@user]', 'reto [@user]', 'vor [@user]']
handler.tags = ['juegos']
handler.command = ['verdad', 'reto', 'vor', 'verdadoreto']

export default handler