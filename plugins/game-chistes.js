import { leerDatos, elegirSinRepetir } from '../lib/simple.js'

let handler = async (m, { command }) => {
  if (/^poem/.test(command)) {
    const poema = elegirSinRepetir(`poema:${m.chat}`, leerDatos('poemas'))
    if (!poema) return m.reply('_No hay poemas guardados._')
    return m.reply(`${poema.map(l => `_${l}_`).join('\n')} 📜`)
  }

  const chiste = elegirSinRepetir(`chiste:${m.chat}`, leerDatos('chistes'))
  if (!chiste) return m.reply('_No hay chistes guardados._')

  return m.reply(chiste.map(l => `_${l}_`).join('\n'))
}

handler.command = ['chiste', 'chistes', 'joke', 'poema', 'poemas', 'poem']

export default handler
