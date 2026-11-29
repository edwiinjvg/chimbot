import { leerDatos, elegirSinRepetir } from '../lib/helpers/data.js'

// Los chistes están en storage/data/chistes.json (cada chiste es una lista de líneas)
let handler = async (m) => {
  const chiste = elegirSinRepetir(`chiste:${m.chat}`, leerDatos('chistes'))
  if (!chiste) return m.reply('_No hay chistes guardados._')

  return m.reply(chiste.map(l => `_${l}_`).join('\n'))
}

handler.help = ['chiste']
handler.tags = ['juegos']
handler.command = ['chiste', 'chistes', 'joke']

export default handler