import { readData, pickNew } from '../../lib/simple.js'

let handler = async m => {
  const chiste = pickNew(`chiste:${m.chat}`, readData('game/joke'))
  if (!chiste) return m.reply('_No hay chistes guardados._')
  return m.reply(chiste.map(l => `_${l}_`).join('\n'))
}

handler.command = ['chiste', 'chistes', 'joke']

export default handler
