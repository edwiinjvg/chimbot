// .crear <descripción>: genera una imagen con IA (FLUX en Cloudflare Workers AI, gratis ~170 al día)
// La cuenta y el token van en global.ia.cloudflare de config.js
import { precios } from '../lib/economia.js'

const modeloImagen = '@cf/black-forest-labs/flux-1-schnell'
const maxTexto = 500
const ocupados = new Set()

const revisar = `Recibes la descripción de una imagen que alguien quiere generar. Responde SOLO un JSON así:
{"prompt": "...", "adulto": false, "menores": false}
- "prompt": la descripción traducida al inglés y un poco más detallada para un generador de imágenes (sin cambiar lo que pidió).
- "adulto": true si pide desnudos, contenido sexual o pornográfico.
- "menores": true si en la imagen sale algún niño, niña o menor de edad.`

// Traduce y revisa el pedido con la IA de texto (Groq primero porque es más rápido; si no, Gemini)
async function prepararPedido(texto) {
  const ia = global.ia || {}
  const intentos = []
  if (ia.groq?.key) intentos.push(async () => {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ia.groq.key}` },
      body: JSON.stringify({ model: ia.groq.modelos?.[0] || 'openai/gpt-oss-120b', response_format: { type: 'json_object' }, messages: [{ role: 'system', content: revisar }, { role: 'user', content: texto }] }),
      signal: AbortSignal.timeout(15_000)
    })
    if (!res.ok) throw new Error(`groq HTTP ${res.status}`)
    return (await res.json()).choices?.[0]?.message?.content
  })
  if (ia.key) intentos.push(async () => {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${ia.modelos?.[0] || 'gemini-3.5-flash-lite'}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ia.key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: revisar }] }, contents: [{ role: 'user', parts: [{ text: texto }] }], generationConfig: { responseMimeType: 'application/json' } }),
      signal: AbortSignal.timeout(15_000)
    })
    if (!res.ok) throw new Error(`gemini HTTP ${res.status}`)
    return (await res.json()).candidates?.[0]?.content?.parts?.[0]?.text
  })
  for (const intento of intentos) {
    try {
      const datos = JSON.parse((await intento()).replace(/^```(json)?|```$/g, '').trim())
      if (datos.prompt) return { prompt: String(datos.prompt), adulto: !!datos.adulto, menores: !!datos.menores, revisado: true }
    } catch {}
  }
  return { prompt: texto, adulto: false, menores: false, revisado: false }
}

// Por si la IA de texto no pudo revisar el pedido
const pareceAdulto = t => /\b(desnud|porn|sex|tetas|culo|pene|verga|vagina|nude|naked|nsfw|hentai|xxx)/i.test(t)

let handler = async (m, { conn, text, usedPrefix, command, user, chat }) => {
  const cf = global.ia?.cloudflare
  if (!cf?.cuenta || !cf?.token) {
    await m.reply(m.isOwner
      ? '_Faltan los datos de Cloudflare: ponlos en *global.ia.cloudflare* de config.js y reinicia el bot._'
      : '_La creación de imágenes todavía no está configurada._')
    return false
  }

  const texto = (text || m.quoted?.text || '').trim()
  if (!texto) {
    await m.reply(`_Escribe qué quieres que dibuje, por ejemplo: *${usedPrefix + command} un burro con la camiseta de Colombia*_`)
    return false
  }
  if (texto.length > maxTexto) {
    await m.reply(`_La descripción no puede pasar de *${maxTexto}* caracteres._`)
    return false
  }
  if (ocupados.has(m.sender)) {
    await m.reply('_Espera a que termine tu imagen anterior._')
    return false
  }

  ocupados.add(m.sender)
  await m.espera('🎨')
  try {
    const pedido = await prepararPedido(texto)
    const adulto = pedido.adulto || (!pedido.revisado && pareceAdulto(texto))

    // Nunca: contenido sexual con menores
    if (adulto && pedido.menores) {
      await m.reply('_Eso no lo voy a hacer._')
      return false
    }
    // Contenido +18: solo con .on nsfw y para registrados mayores de edad, como los demás comandos +18
    if (adulto && !(m.isGroup && chat?.nsfw)) {
      await m.reply(global.messages.nsfw)
      return false
    }
    if (adulto && !(user?.registered && user.age >= 18)) {
      await m.reply(global.messages.adult)
      return false
    }

    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cf.cuenta}/ai/run/${modeloImagen}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cf.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: pedido.prompt, steps: 6 }),
      signal: AbortSignal.timeout(60_000)
    })
    const json = await res.json().catch(() => ({}))
    if (!json.result?.image) {
      const error = (json.errors || []).map(e => `${e.code}: ${e.message}`).join(' | ') || `HTTP ${res.status}`
      // Cloudflare tiene su propio filtro y no genera nada que considere +18 (aunque el grupo tenga nsfw)
      if (/nsfw/i.test(error)) {
        await m.reply('_No puedo generar esa imagen, el generador la bloqueó por contenido +18. Prueba describiéndola de otra forma._ 🚫')
        return false
      }
      console.error('❌ crear:', error.slice(0, 200))
      await m.reply(res.status === 429 || /allocation|limit|quota/i.test(error)
        ? '_Se acabaron las imágenes gratis de hoy, inténtalo mañana._ ⏳'
        : global.messages.error)
      return false
    }

    await conn.sendMessage(m.chat, { image: Buffer.from(json.result.image, 'base64') }, { quoted: m })
  } catch (e) {
    console.error('❌ crear:', e.message)
    await m.reply(global.messages.error)
    return false
  } finally {
    ocupados.delete(m.sender)
  }
}

handler.command = ['iaimg','crea', 'crear', 'dibuja', 'dibujar', 'dalle', 'imagina', 'genera', 'generar']
handler.diamonds = (m, { text }) => (text || m.quoted?.text || '').trim() ? precios.iaImagen : 0

export default handler
