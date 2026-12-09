import { economia, azar } from '../../lib/economy.js'
import { leerDatos, elegirSinRepetir } from '../../lib/simple.js'

const cfg = economia.work

let handler = async (m, { user }) => {
  const trabajo = elegirSinRepetir(`work:${m.sender}`, leerDatos('economy/work'))
  const { texto, emoji = '🪙' } = typeof trabajo === 'string' ? { texto: trabajo } : trabajo ?? {}
  if (!texto) {
    await m.reply('_No hay trabajos guardados._')
    return false
  }

  const monedas = azar(cfg.monedas)
  user.coins += monedas
  user.exp += azar(cfg.exp)

  const premio = `*${monedas}* monedas`
  const frase = texto.includes('{monedas}') ? texto.replace('{monedas}', premio) : `${texto} ${premio}`
  return m.reply(`_¡${frase}!_ ${emoji}`.replaceAll('¡*', '*¡'))
}

handler.command = ['work', 'trabajar']
handler.registered = true
handler.exp = 0
handler.cooldown = {
  key: 'lastWork',
  time: cfg.espera,
  message: ms => {
    const minutos = Math.floor(ms / 60000)
    const segundos = Math.floor((ms % 60000) / 1000)
    return `_¡Estás cansado!_ ⚠️\n_Vuelve a trabajar en ${minutos}m ${segundos}s._ ⏰`
  }
}

export default handler
