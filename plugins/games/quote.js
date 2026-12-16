import { readData, pickNew } from '../../lib/simple.js'

let handler = async m => {
  const cita = pickNew(`frase:${m.chat}`, readData('game/quote'))
  if (!cita) return m.reply('_No hay frases guardadas._')
  return m.reply(`_“${cita.frase}”_ 🕯️\n\n_—${cita.autor}_`)
}

handler.command = ['quote', 'frase', 'frases']

export default handler
