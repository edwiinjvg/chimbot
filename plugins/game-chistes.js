import { leerDatos, elegirSinRepetir } from '../lib/simple.js'

let handler = async (m, { command }) => {
  if (/^poem/.test(command)) {
    const poema = elegirSinRepetir(`poema:${m.chat}`, leerDatos('poemas'))
    if (!poema) return m.reply('_No hay poemas guardados._')
    const versos = (poema.versos || poema).map(l => l ? `_${l}_` : '').join('\n')
    return m.reply(`${versos} 📜${poema.autor ? `\n\n_—${poema.autor}_` : ''}`)
  }

  if (/^frase/.test(command)) {
    const cita = elegirSinRepetir(`frase:${m.chat}`, leerDatos('frases'))
    if (!cita) return m.reply('_No hay frases guardadas._')
    return m.reply(`_“${cita.frase}”_ 🕯️\n\n_—${cita.autor}_`)
  }

  const chiste = elegirSinRepetir(`chiste:${m.chat}`, leerDatos('chistes'))
  if (!chiste) return m.reply('_No hay chistes guardados._')

  return m.reply(chiste.map(l => `_${l}_`).join('\n'))
}

handler.command = ['chiste', 'chistes', 'joke', 'poema', 'poemas', 'poem', 'frase', 'frases']

export default handler
