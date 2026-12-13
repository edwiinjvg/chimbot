import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { economia } from '../../lib/economy.js'

const tiempoLimite = 30 * 1000
const premioBase = economia.bandera.monedas
const emojiPista = '👍'
const activos = new Map()

const limpiar = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const sinRelleno = t => t.replace(/^(creo que |pues |obvio |seguro )?(es |son )?(la (bandera )?de |de )?(el |la |los |las )?/, '').trim()
const huecos = nombre => nombre.split(' ').map(p => p[0] + ' _'.repeat(Math.max(p.length - 1, 0))).join('   ')
const borrar = (conn, j) => j.claves.splice(0).forEach(k => conn.sendMessage(k.remoteJid, { delete: k }).catch(() => {}))
const imagen = codigo => `https://flagcdn.com/w640/${codigo}.png`

let handler = async (m, { conn }) => {
  const actual = activos.get(m.chat)
  if (actual) {
    const enviado = await conn.sendMessage(m.chat, { image: { url: imagen(actual.codigo) }, caption: `- _Todavía nadie adivina esta bandera, ¡respondan!_ ⏳${actual.pista ? '' : `\n- _Reacciona con ${emojiPista} para ver una pista._`}` }, { quoted: m })
    if (enviado?.key?.id) {
      borrar(conn, actual)
      actual.mensajes.add(enviado.key.id)
      actual.claves.push(enviado.key)
    }
    return
  }

  const pais = elegirSinRepetir(`bandera:${m.chat}`, leerDatos('game/flag'))
  if (!pais?.codigo) return m.reply('_No hay países guardados._')

  await m.espera()
  const juego = {
    ...pais,
    respuestas: [pais.nombre, ...(pais.acepta || [])].map(r => sinRelleno(limpiar(r))),
    pista: null, mensajes: new Set(), claves: [], origen: m
  }
  try {
    const enviado = await conn.sendMessage(m.chat, {
      image: { url: imagen(pais.codigo) },
      caption: `*¿De qué país es esta bandera?* 🚩\n\n- _Tienen *${tiempoLimite / 1000}* segundos._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`
    }, { quoted: m })
    if (enviado?.key?.id) {
      juego.mensajes.add(enviado.key.id)
      juego.claves.push(enviado.key)
    }
  } catch (e) {
    console.error('❌ bandera:', e.message)
    await m.reply(global.messages.error)
    return false
  }

  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    Promise.resolve(m.reply(`- _¡Se acabó el tiempo! Nadie la adivinó._ ⏰\n- _Era la bandera de *${juego.nombre}*._ 🚩`)).catch(() => {}).finally(() => borrar(conn, juego))
  }, tiempoLimite)
  activos.set(m.chat, juego)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    juego.pista = huecos(juego.nombre)
    await conn.sendMessage(m.chat, { text: `- _Pista: *${juego.pista}*_ 💡\n- _Está en *${juego.continente}*._ 🌎\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙` }, { quoted: juego.origen })
    return true
  }

  if (!m.text) return false
  if (global.config.prefixes.some(p => m.text.trim().startsWith(p))) return false

  const intento = sinRelleno(limpiar(m.text))
  if (!intento || intento.length > 60 || !juego.respuestas.includes(intento)) return false

  clearTimeout(juego.timer)
  activos.delete(m.chat)

  const monedas = juego.pista ? Math.floor(premioBase / 2) : premioBase
  let premio
  if (user.registered) {
    user.coins += monedas
    premio = `- _Gana *${monedas}* monedas._ 🪙`
  } else {
    premio = '- _No está registrado, no recibe premio._'
  }

  await conn.sendMessage(m.chat, {
    text: `- _*¡${tag(m.sender)}* acertó! Era la bandera de *${juego.nombre}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  borrar(conn, juego)
  return true
}

handler.command = ['bandera', 'banderas', 'flag']
handler.exp = 0

export default handler
