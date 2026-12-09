import { leerDatos, elegirSinRepetir } from '../lib/simple.js'

let handler = async m => {
  const chiste = elegirSinRepetir(`chiste:${m.chat}`, leerDatos('game/chistes'))
  if (!chiste) return m.reply('_No hay chistes guardados._')
  return m.reply(chiste.map(l => `_${l}_`).join('\n'))
}

handler.command = ['chiste', 'chistes', 'joke']

export default handler
