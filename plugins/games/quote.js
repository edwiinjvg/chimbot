import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'

let handler = async m => {
  const cita = elegirSinRepetir(`frase:${m.chat}`, leerDatos('game/quote'))
  if (!cita) return m.reply('_No hay frases guardadas._')
  return m.reply(`_“${cita.frase}”_ 🕯️\n\n_—${cita.autor}_`)
}

handler.command = ['quote', 'frase', 'frases']

export default handler
