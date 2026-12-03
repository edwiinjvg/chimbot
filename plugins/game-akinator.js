import { getJson } from '../lib/helpers/http.js'
import { tag } from '../lib/simple.js'

const api = 'https://api.lolhuman.xyz/api/akinator'
const inactividad = 3 * 60 * 1000
const maxPreguntas = 80
const maxIntentos = 3
const partidas = new Map()
const traducciones = new Map()

const limpiar = t => String(t).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

const acciones = [
  [0, /^(s|si+|sip|simon|yes|y|1)$/],
  [1, /^(n|no+|nop|nel|nah|2)$/],
  [2, /^(ns|nose|no se|no lo se|ni idea|nidea|3)$/],
  [3, /^(p|prob|probable|probablemente|quizas|tal vez|creo que si|4)$/],
  [4, /^(pn|prob no|probablemente no|creo que no|5)$/],
  ['atras', /^(atras|volver|back)$/],
  ['parar', /^(parar|salir|terminar|stop|me rindo|rendirse)$/]
]
const accionDe = texto => acciones.find(([, r]) => r.test(texto))?.[0] ?? null

async function llamar(ruta, params = {}) {
  const qs = new URLSearchParams({ apikey: global.lolhuman.key, ...params })
  const json = await getJson(`${api}/${ruta}?${qs}`, { timeout: 30_000 })
  if (json.status !== 200 || !json.result) throw new Error(String(json.message || 'sin resultado'))
  return json.result
}

const conGoogle = async texto => {
  const json = await getJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=es&dt=t&q=${encodeURIComponent(texto)}`, { timeout: 6_000 })
  return json[0].map(x => x[0]).join('').trim()
}

const conGemma = texto => Promise.any(['gemma-4-26b-a4b-it', 'gemma-4-31b-it'].map(async modelo => {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `Traduce del indonesio al español este texto del juego Akinator. Responde solo con la traducción, sin comillas:\n${texto}` }] }],
      generationConfig: { thinkingConfig: { thinkingLevel: 'minimal' } }
    }),
    signal: AbortSignal.timeout(8_000)
  })
  const json = await res.json()
  const es = (json.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim()
  if (!es) throw new Error('sin traducción')
  return es
}))

async function traducir(texto) {
  if (!texto) return ''
  if (traducciones.has(texto)) return traducciones.get(texto)
  for (const traductor of [conGoogle, ...(global.ia?.key ? [conGemma] : [])]) {
    try {
      const es = await traductor(texto)
      if (!es) continue
      if (traducciones.size > 2000) traducciones.clear()
      traducciones.set(texto, es)
      return es
    } catch {}
  }
  return texto
}

const esJugador = (m, p) => m.sender === p.jugador || (p.jugadorPn && m.pn?.(m.sender) === p.jugadorPn)

function terminar(p) {
  clearTimeout(p.timer)
  if (partidas.get(p.chat) === p) partidas.delete(p.chat)
}

function vigilar(conn, p) {
  clearTimeout(p.timer)
  p.timer = setTimeout(() => {
    if (partidas.get(p.chat) !== p) return
    partidas.delete(p.chat)
    conn.sendMessage(p.chat, { text: '_La partida de Akinator se cerró porque nadie respondió._ ⏰' }).catch(() => {})
  }, inactividad)
}

const textoPregunta = p => `_*${p.numero}.* ${p.pregunta}_ 🧞`

async function siguiente(conn, m, p, r, previo = '') {
  p.session = r.session || p.session
  p.step = r.step ?? p.step
  const antes = previo ? `${previo}\n\n` : ''

  if (r.name) {
    p.intentos++
    p.adivinando = r
    const descripcion = await traducir(r.description)
    const texto = `${antes}- _Creo que es... *${r.name}*_ 🧞${descripcion ? `\n- _${descripcion}_` : ''}\n\n_¿Acerté? Responde *sí* o *no*._`
    if (r.image) {
      try {
        return await conn.sendMessage(p.chat, { image: { url: r.image }, caption: texto }, { quoted: m })
      } catch {}
    }
    return conn.sendMessage(p.chat, { text: texto }, { quoted: m })
  }

  p.numero++
  if (p.numero > maxPreguntas) {
    terminar(p)
    return m.reply('_Me rindo, no sé quién es. Me ganaste._ 😤🧞')
  }
  p.pregunta = await traducir(r.question)
  return conn.sendMessage(p.chat, { text: `${antes}${textoPregunta(p)}` }, { quoted: m })
}

async function jugar(conn, m, p, accion) {
  if (accion === 'parar') {
    terminar(p)
    return m.reply('_Partida de Akinator terminada._ 🧞')
  }

  if (p.adivinando) {
    if (accion === 0) {
      terminar(p)
      return m.reply('_¡Lo sabía! Nadie le gana a Akinator._ 😎🧞')
    }
    if (accion !== 1) return m.reply('_Responde *sí* o *no*: ¿acerté?_ 🧞')
    p.adivinando = null
    if (p.intentos >= maxIntentos || p.numero >= maxPreguntas) {
      terminar(p)
      return m.reply('_Me ganaste, no sé quién es._ 😤🧞')
    }
    const r = await llamar('answer', { server: p.server, session: p.session, step: p.step, answer: 2 })
    return siguiente(conn, m, p, r, '_Uy, casi. Sigamos..._ 🧞')
  }

  if (accion === 'atras') {
    if (p.numero <= 1) return m.reply('_Esa es la primera pregunta, no hay cómo volver._ 🧞')
    const r = await llamar('back', { server: p.server, session: p.session, step: p.step })
    p.numero -= 2
    return siguiente(conn, m, p, r)
  }

  const r = await llamar('answer', { server: p.server, session: p.session, step: p.step, answer: accion })
  return siguiente(conn, m, p, r)
}

let handler = async (m, { conn, text }) => {
  if (!global.lolhuman?.key) {
    await m.reply(m.isOwner
      ? '_Falta la key de lolhuman: ponla en *global.lolhuman.key* de config.js y reinicia el bot._'
      : '_Akinator todavía no está configurado._')
    return false
  }

  const actual = partidas.get(m.chat)
  if (actual) {
    if (!esJugador(m, actual)) {
      return m.reply(`_Ya hay una partida de Akinator con *${tag(actual.jugador)}*, espera a que termine._ 🧞`, { mentions: [actual.jugador] })
    }
    if (accionDe(limpiar(text || '')) === 'parar') return jugar(conn, m, actual, 'parar')
    return m.reply(actual.adivinando ? '_Responde *sí* o *no*: ¿acerté?_ 🧞' : textoPregunta(actual))
  }

  await m.espera('🧞')
  try {
    const r = await llamar('start')
    const p = {
      chat: m.chat, jugador: m.sender, jugadorPn: m.pn?.(m.sender),
      server: r.server, session: r.session, step: r.step,
      pregunta: await traducir(r.question), numero: 1, intentos: 0, adivinando: null, ocupado: false
    }
    partidas.set(m.chat, p)
    vigilar(conn, p)
    await m.reply(`- _Piensa en un personaje, real o ficticio, y yo lo adivino._ 🧞\n- _Responde con *sí*, *no*, *no sé*, *probablemente* o *probablemente no*._\n- _Escribe *atrás* para corregir o *parar* para terminar._\n\n${textoPregunta(p)}`)
  } catch (e) {
    console.error('❌ akinator:', e.message)
    await m.reply('_Akinator no responde ahora, inténtalo en un rato._ 🧞')
    return false
  }
}

handler.before = async (m, { conn }) => {
  const p = partidas.get(m.chat)
  if (!p || m.fromMe || !m.text || !esJugador(m, p)) return false
  if (global.config.prefixes.some(x => m.text.trim().startsWith(x))) return false
  const accion = accionDe(limpiar(m.text))
  if (accion === null) return false
  if (p.ocupado) return true

  p.ocupado = true
  vigilar(conn, p)
  try {
    await jugar(conn, m, p, accion)
  } catch (e) {
    console.error('❌ akinator:', e.message)
    await m.reply('_Akinator se trabó, responde otra vez._ 🧞')
  } finally {
    p.ocupado = false
  }
  return true
}

handler.command = ['akinator', 'aki']
handler.exp = 0

export default handler
