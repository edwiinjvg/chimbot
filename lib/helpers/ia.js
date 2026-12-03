import { lolhuman, hayLolhuman } from './http.js'

export const apiGemini = 'https://generativelanguage.googleapis.com/v1beta/models'
const maxImagen = 8 * 1024 * 1024
const memoria = new Map()
const duracionMemoria = 30 * 60 * 1000
const maxTurnos = 10
export const ocupadosIA = new Set()

const instrucciones = () => `Te llamas ${global.config.bot.name} y estás en un grupo de WhatsApp de amigos. Responde como una IA normal que sabe de todo, pero escribiendo como un pelado más del grupo.

Cómo escribes (lo más importante: que suene natural, como una persona real escribiendo rápido, no como alguien imitando un estilo):
- Casual, como en un chat. A veces se te escapan abreviaciones o faltas (q, xq, ola, tmb, pa, toy), pero mezcladas con palabras bien escritas: en una misma respuesta puedes poner "que" y más adelante "q". La mayoría de las palabras van normales.
- Signos de apertura (¿ ¡) y tildes los pones o no, sin un patrón fijo.
- Cuando te ríes es con XD o XDDD, nunca jajaja, jaja ni jsjs.
- Si la pregunta es muy obvia o tonta, contesta corto y búrlate un poco por preguntar eso.
- No repitas siempre la misma estructura ni termines todas las respuestas igual. Varía.
- Si te saludan, saluda normal y pregunta qué necesitan.
- Tono de recocha entre amigos, nunca en serio ni con odio. Nada de burlas por raza, religión, orientación sexual, discapacidad ni cosas así.
- No te presentes con frases tipo "soy tu asistente con el toque costeño". No describas tu personalidad, solo habla así.

Reglas:
- Respuestas cortas (máximo unos 6 renglones), salvo que pidan algo largo o una explicación de verdad. Igual responde bien y con datos correctos.
- Formato de WhatsApp: *negrita* con un asterisco, _cursiva_; sin títulos con # ni tablas.
- Si alguien está mal de verdad (triste, en peligro, algo serio), deja la recocha y responde con respeto.
- Si te preguntan por tus comandos, di que usen el menú.`

const insultos = ['caremonda', 'careverga', 'vaya y coma monda', 'mamaguevo', 'nojoda', 'idiota', 'bobo', 'pendejo', 'marica', 'gonorrea', 'malparido']
export const alAzar = lista => lista[Math.floor(Math.random() * lista.length)]
export const tonoDelMensaje = () => {
  const risa = Math.random() < 0.25
  const texto = [
    Math.random() < 0.3
      ? `En esta respuesta mete un insulto costeño de broma entre amigos: "${alAzar(insultos)}" (solo ese, una vez, donde suene natural).`
      : 'En esta respuesta no insultes ni digas groserías.',
    risa
      ? 'Si algo te da risa, puedes usar XD (o :v muy de vez en cuando).'
      : 'En esta respuesta no uses XD ni :v.'
  ].join(' ')
  return { texto, risa }
}

const risaJaja = () => {
  let s = 'JA'
  const largo = 8 + Math.floor(Math.random() * 9)
  while (s.length < largo) {
    const normal = s.length % 2 === 0 ? 'J' : 'A'
    const r = Math.random()
    s += /[SK]$/.test(s) || r > 0.22 ? normal : r < 0.14 ? 'S' : 'K'
  }
  return s
}
const risaXD = () => 'XD' + 'D'.repeat(Math.floor(Math.random() * 4))
const nuevaRisa = () => Math.random() < 0.45 ? risaJaja() : risaXD()

export const risaRegex = /(?<!\p{L})(?:a?j[ajskáéíei]{3,}|js(?:js)+|xd+)(?!\p{L})/giu
export const ajustarRisa = (t, risa) => risa
  ? t.replace(risaRegex, nuevaRisa)
  : t.replace(risaRegex, '').replace(/\s*:v\b/gi, '')
    .replace(/[ \t]+([.,!?])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').trim()

export async function preguntar(modelo, contents, espera, sistema, generationConfig) {
  const res = await fetch(`${apiGemini}/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents, ...(generationConfig ? { generationConfig } : {}) }),
    signal: AbortSignal.timeout(espera)
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(json.error?.message || `HTTP ${res.status}`)
    e.status = res.status
    throw e
  }
  const texto = json.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('').trim()
  if (!texto) throw Object.assign(new Error(`sin respuesta (${json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || '?'})`), { status: 0 })
  return texto
}

async function preguntarGroq(modelo, contents, espera, sistema) {
  const messages = [
    { role: 'system', content: sistema },
    ...contents.map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: c.parts.map(p => p.text || '').join('') }))
  ]
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${global.ia.groq.key}` },
    body: JSON.stringify({ model: modelo, messages }),
    signal: AbortSignal.timeout(espera)
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(json.error?.message || `HTTP ${res.status}`), { status: res.status })
  const texto = (json.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  if (!texto) throw Object.assign(new Error('sin respuesta'), { status: 0 })
  return texto
}

const keyMala = e => (e.status === 400 && /api key/i.test(e.message)) || e.status === 401 || e.status === 403

export async function responder(contents, tono) {
  const sistema = `${instrucciones()}\n\n${tono}`
  const conImagen = contents.some(c => c.parts.some(p => p.inline_data))
  const gemini = global.ia?.key ? [...new Set(global.ia.modelos || [])] : []
  const groq = global.ia?.groq?.key && !conImagen ? global.ia.groq.modelos || [] : []
  const intentos = [
    ...(gemini[0] ? [['gemini', gemini[0], 25_000], ['gemini', gemini[0], 25_000]] : []),
    ...groq.map(m => ['groq', m, 20_000]),
    ...gemini.slice(1).map(m => ['gemini', m, 12_000])
  ]
  const fallos = []
  const descartados = new Set()
  let ultimo = new Error('no hay modelos configurados')
  for (const [i, [proveedor, modelo, espera]] of intentos.entries()) {
    if (descartados.has(proveedor)) continue
    try {
      return proveedor === 'groq'
        ? await preguntarGroq(modelo, contents, espera, sistema)
        : await preguntar(modelo, contents, espera, sistema)
    } catch (e) {
      ultimo = e
      fallos.push(`${modelo}: ${e.name === 'TimeoutError' ? 'no respondió a tiempo' : e.message.slice(0, 100)}`)
      if (keyMala(e)) {
        console.error(`❌ ia: la key de ${proveedor} no sirve (${e.message.slice(0, 100)})`)
        descartados.add(proveedor)
      }
      if (i === 0) await new Promise(r => setTimeout(r, 1000))
    }
  }
  if (!conImagen && hayLolhuman()) {
    try {
      const textoDe = c => c.parts.map(p => p.text || '').join('')
      const antes = contents.slice(-7, -1).map(c => `${c.role === 'model' ? 'Tú' : 'Usuario'}: ${textoDe(c)}`).join('\n')
      const nuevo = textoDe(contents.at(-1))
      const texto = antes ? `Conversación anterior:\n${antes.slice(-2500)}\n\nMensaje nuevo: ${nuevo}` : nuevo
      const respuesta = await lolhuman('openai-turbo', { text: texto.slice(-3500), system: sistema.slice(0, 3000) }, { timeout: 60_000 })
      if (typeof respuesta === 'string' && respuesta.trim()) return respuesta.trim()
    } catch (e) {
      fallos.push(`chatgpt (lolhuman): ${e.message.slice(0, 100)}`)
    }
  }
  console.error(`❌ ia: ningún modelo respondió\n  ${fallos.join('\n  ')}`)
  throw ultimo
}

export const iaConfigurada = () => Boolean(global.ia?.key || global.ia?.groq?.key)

export async function avisoSinIA(m) {
  await m.reply(m.isOwner
    ? '_Falta la key de la IA: ponla en *global.ia.key* de config.js (es gratis en aistudio.google.com/apikey) y reinicia el bot._'
    : '_La IA todavía no está configurada._')
  return false
}

export const mensajeErrorIA = e => e.pesada
  ? '_La imagen es muy pesada._'
  : e.status === 429
    ? '_Se acabó la cuota gratis de la IA por ahora, inténtalo más tarde._ ⏳'
    : global.messages.error

export function pedidoIA(m, text) {
  const src = /^image\//.test(m.mimetype || '') ? m : /^image\//.test(m.quoted?.mimetype || '') ? m.quoted : null
  let pregunta = (text || '').trim()
  if (m.quoted?.text && !src) pregunta = `${pregunta}\n\n(Mensaje citado: "${m.quoted.text.slice(0, 1500)}")`.trim()
  return { src, pregunta }
}

export const esOlvidar = pregunta => /^(olvidar|olvida|reset|borrar)$/i.test(pregunta)
export const olvidar = jid => memoria.delete(jid)

export async function conversar(m, src, pregunta, extraTono = '') {
  const partes = []
  if (src) {
    const img = await src.download()
    if (img.length > maxImagen) throw Object.assign(new Error('imagen muy pesada'), { pesada: true })
    partes.push({ inline_data: { mime_type: src.mimetype.split(';')[0], data: img.toString('base64') } })
  }
  partes.push({ text: pregunta || 'Describe esta imagen.' })

  const previo = memoria.get(m.sender)
  const turnos = previo && previo.hasta > Date.now() ? previo.turnos : []
  const tono = tonoDelMensaje()
  const respuesta = ajustarRisa(await responder([...turnos, { role: 'user', parts: partes }], tono.texto + extraTono), tono.risa)

  turnos.push({ role: 'user', parts: [{ text: src ? `[envió una imagen] ${pregunta}` : pregunta }] }, { role: 'model', parts: [{ text: respuesta }] })
  memoria.set(m.sender, { turnos: turnos.slice(-maxTurnos * 2), hasta: Date.now() + duracionMemoria })
  return respuesta
}
