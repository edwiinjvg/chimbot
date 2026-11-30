import { buscarVerUnaVez, revelar } from '../lib/events/antiviewonce.js'

// Responde a una foto/video/audio de "ver una vez" con .ver para verla
let handler = async (m, { conn }) => {
  const vo = m.quoted ? buscarVerUnaVez(m) : null
  if (!vo) return m.reply('_Responde a una foto, video o audio de "ver una vez"._')

  await m.espera()
  try {
    await revelar(conn, m, vo)
  } catch (e) {
    console.error('❌ ver:', e.message)
    await m.reply('_No pude abrirlo, puede que ya haya expirado._')
    return false
  }
}

handler.command = ['ver', 'rvo', 'readviewonce']

export default handler
