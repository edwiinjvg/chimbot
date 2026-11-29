// .ia <pregunta>: responde con Gemini (Google). La key y los modelos van en global.ia de config.js
const api = 'https://generativelanguage.googleapis.com/v1beta/models'
const maxImagen = 8 * 1024 * 1024
const memoria = new Map() // usuario -> { turnos, hasta }
const duracionMemoria = 30 * 60 * 1000
const maxTurnos = 10
const ocupados = new Set()

const instrucciones = () => `Te llamas ${global.config.bot.name} y estás en un grupo de WhatsApp de amigos. Responde como una IA normal que sabe de todo, pero escribiendo como un pelado más del grupo.

Cómo escribes:
- Casual, como en un chat: faltas de ortografía a propósito y abreviaciones (q en vez de que, xq, ola en vez de hola, tmb, pa, toy, nmms, etc.), sin exagerar al punto de que no se entienda.
- Casi sin signos de apertura (¿ ¡) y sin tildes a veces.
- Cuando algo te da risa escribes XD o XDDDD (nunca jajaja). A veces usas :v
- Groserías e insultos costeños de broma (caremonda, careverga, vaya y coma monda, mamaguevo, nojoda, idiota, etc.) solo de vez en cuando, más o menos en una de cada tres respuestas, y uno solo por respuesta. Si la pregunta es normal, responde normal con tu forma casual de escribir.
- Si la pregunta es muy obvia o tonta, ahí sí contesta y bárdealo, por ejemplo "1+1? 2, idiota XD".
- XD y :v tampoco van en todas las respuestas, solo cuando de verdad algo es gracioso.
- Si te saludan, saluda normal y pregunta q necesitan.
- Todo en tono de recocha entre amigos, nunca en serio ni con odio. Nada de insultos por raza, religión, orientación sexual, discapacidad ni cosas así.
- No te presentes con frases tipo "soy tu asistente con el toque costeño". No describas tu personalidad, solo habla así.

Reglas:
- Respuestas cortas (máximo unos 6 renglones), salvo que pidan algo largo o una explicación de verdad. Igual responde bien y con datos correctos.
- Formato de WhatsApp: *negrita* con un asterisco, _cursiva_; sin títulos con # ni tablas.
- Si alguien está mal de verdad (triste, en peligro, algo serio), deja la recocha y responde con respeto.
- Si te preguntan por tus comandos, di que usen el menú.`

async function preguntar(modelo, contents, espera) {
  const res = await fetch(`${api}/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': global.ia.key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: instrucciones() }] }, contents }),
    signal: AbortSignal.timeout(espera)
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(json.error?.message || `HTTP ${res.status}`)
    e.status = res.status
    throw e
  }
  const texto = json.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim()
  if (!texto) throw Object.assign(new Error(`sin respuesta (${json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || '?'})`), { status: 0 })
  return texto
}

// Prueba los modelos en orden hasta que uno responda. El primero se reintenta una vez
// (casi siempre responde); los de respaldo tienen menos tiempo porque cuando están saturados se quedan pegados.
async function responder(contents) {
  const lista = [...new Set(global.ia?.modelos || [])]
  const intentos = [[lista[0], 25_000], [lista[0], 25_000], ...lista.slice(1).map(m => [m, 12_000])]
  const fallos = []
  for (const [i, [modelo, espera]] of intentos.entries()) {
    try {
      const texto = await preguntar(modelo, contents, espera)
      return texto
    } catch (e) {
      fallos.push(`${modelo}: ${e.name === 'TimeoutError' ? 'no respondió a tiempo' : e.message.slice(0, 100)}`)
      // Key mala o sin permiso: no sirve probar otro modelo
      if ((e.status === 400 && /api key/i.test(e.message)) || e.status === 401 || e.status === 403) {
        console.error(`❌ ia: la key no sirve (${e.message.slice(0, 100)})`)
        throw e
      }
      if (i === 0) await new Promise(r => setTimeout(r, 1000))
      if (i === intentos.length - 1) {
        console.error(`❌ ia: ningún modelo respondió\n  ${fallos.join('\n  ')}`)
        throw e
      }
    }
  }
}

let handler = async (m, { text, usedPrefix, command }) => {
  if (!global.ia?.key) {
    await m.reply(m.isOwner
      ? '_Falta la key de la IA: ponla en *global.ia.key* de config.js (es gratis en aistudio.google.com/apikey) y reinicia el bot._'
      : '_La IA todavía no está configurada._')
    return false
  }

  const src = /^image\//.test(m.mimetype || '') ? m : /^image\//.test(m.quoted?.mimetype || '') ? m.quoted : null
  let pregunta = (text || '').trim()
  // Respondiendo a un mensaje de texto, ese texto va como contexto
  if (m.quoted?.text && !src) pregunta = `${pregunta}\n\n(Mensaje citado: "${m.quoted.text.slice(0, 1500)}")`.trim()

  if (!pregunta && !src) {
    await m.reply(`- _Escribe una pregunta, por ejemplo: *${usedPrefix + command} cuál es la capital de Japón*_\n- _También puedes responder a una imagen para preguntar sobre ella._\n- _Con *${usedPrefix + command} olvidar* borro lo que hemos hablado._`)
    return false
  }
  if (/^(olvidar|olvida|reset|borrar)$/i.test(pregunta)) {
    memoria.delete(m.sender)
    await m.reply('_Listo, olvidé lo que habíamos hablado._ 🧠')
    return
  }
  if (ocupados.has(m.sender)) {
    await m.reply('_Espera a que termine de responderte._')
    return false
  }

  ocupados.add(m.sender)
  await m.espera('🤖')
  try {
    const partes = []
    if (src) {
      const img = await src.download()
      if (img.length > maxImagen) {
        await m.reply('_La imagen es muy pesada._')
        return false
      }
      partes.push({ inline_data: { mime_type: src.mimetype.split(';')[0], data: img.toString('base64') } })
    }
    partes.push({ text: pregunta || 'Describe esta imagen.' })

    const previo = memoria.get(m.sender)
    const turnos = previo && previo.hasta > Date.now() ? previo.turnos : []
    const respuesta = await responder([...turnos, { role: 'user', parts: partes }])

    // En la memoria se guarda solo el texto (las imágenes pesan mucho)
    turnos.push({ role: 'user', parts: [{ text: src ? `[envió una imagen] ${pregunta}` : pregunta }] }, { role: 'model', parts: [{ text: respuesta }] })
    memoria.set(m.sender, { turnos: turnos.slice(-maxTurnos * 2), hasta: Date.now() + duracionMemoria })

    await m.reply(respuesta.replace(/\*\*(.+?)\*\*/g, '*$1*'))
  } catch (e) {
    await m.reply(e.status === 429
      ? '_Se acabó la cuota gratis de la IA por ahora, inténtalo más tarde._ ⏳'
      : global.messages.error)
    return false
  } finally {
    ocupados.delete(m.sender)
  }
}

handler.command = ['ia', 'ai', 'gemini', 'chatgpt', 'gpt']

export default handler
