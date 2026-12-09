import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'

let handler = async m => {
  const poema = elegirSinRepetir(`poema:${m.chat}`, leerDatos('game/poem'))
  if (!poema) return m.reply('_No hay poemas guardados._')
  const versos = (poema.versos || poema).map(l => l ? `_${l}_` : '').join('\n')
  return m.reply(`${versos} 📜${poema.autor ? `\n\n_—${poema.autor}_` : ''}`)
}

handler.command = ['poema', 'poemas', 'poem']

export default handler
