import sharp from 'sharp'
import { tag, leerDatos, elegirSinRepetir } from '../../lib/simple.js'
import { getBuffer } from '../../lib/helpers/http.js'
import { economia } from '../../lib/economy.js'

const tiempoLimite = 45 * 1000
const premioBase = economia.personaje.monedas
const emojiPista = '👍'
const activos = new Map()
const preparando = new Set()

const temas = {
  Videojuegos: { pregunta: '¿De qué videojuego es este personaje?', emoji: '🎮', alias: ['videojuegos', 'videojuego', 'juegos', 'juego', 'games', 'vj'] },
  Anime: { pregunta: '¿De qué anime es este personaje?', emoji: '🍥', alias: ['anime', 'animes'] },
  'Películas': { pregunta: '¿De qué película es este personaje?', emoji: '🎬', alias: ['peliculas', 'pelicula', 'pelis', 'peli', 'cine'] },
  Series: { pregunta: '¿De qué serie es este personaje?', emoji: '📺', alias: ['series', 'serie'] },
  Caricaturas: { pregunta: '¿De qué caricatura es este personaje?', emoji: '🎨', alias: ['caricaturas', 'caricatura', 'dibujos', 'cartoons', 'monitos'] }
}

const limpiar = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const sinRelleno = t => t.replace(/^(creo que |pues |obvio |seguro |ya se )?(es |son )?(de )?(el |la |los |las )?/, '').trim()
const huecos = titulo => titulo.split(' ').map(p => [...p].map((c, i) => i === 0 || !/[\p{L}\p{N}]/u.test(c) ? c : '_').join(' ')).join('   ')
const temaDe = arg => Object.keys(temas).find(t => temas[t].alias.includes(limpiar(arg)))

const difuminado = { inicio: 22, pista: 10 }

async function prepararImagen(url) {
  const buffer = await getBuffer(url, { timeout: 20_000 })
  const { data: nitida, info } = await sharp(buffer, { density: 150 })
    .flatten({ background: '#ffffff' })
    .resize(720, 720, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 88 })
    .toBuffer({ resolveWithObject: true })
  const escala = Math.max(info.width, info.height) / 720
  const borrosa = nivel => sharp(nitida).blur(Math.max(1, nivel * escala)).jpeg({ quality: 85 }).toBuffer()
  return { nitida, foto: await borrosa(difuminado.inicio), fotoPista: await borrosa(difuminado.pista) }
}

async function elegir(chat, tema) {
  const datos = leerDatos('game/character', {})
  const conDatos = Object.keys(temas).filter(t => datos[t]?.length)
  for (let intento = 0; intento < 3; intento++) {
    const cual = tema || conDatos[Math.floor(Math.random() * conDatos.length)]
    const p = elegirSinRepetir(`personaje:${chat}:${cual}`, datos[cual] || [])
    if (!p?.imagen) continue
    try {
      return { ...p, tema: cual, ...await prepararImagen(p.imagen) }
    } catch (e) {
      console.error('❌ personaje:', p.personaje, e.message)
    }
  }
  return null
}

const opciones = usedPrefix => `- _Elige un tema: ${Object.values(temas).map(t => `*${usedPrefix}personaje ${t.alias[0]}*`).join(', ')}._\n- _O solo *${usedPrefix}personaje* para uno al azar._ 🎲`

let handler = async (m, { conn, args, usedPrefix }) => {
  const actual = activos.get(m.chat)
  if (actual) {
    const enviado = await conn.sendMessage(m.chat, { image: actual.pista ? actual.fotoPista : actual.foto, caption: `- _Todavía nadie adivina, ¡respondan!_ ⏳${actual.pista ? '' : `\n- _Reacciona con ${emojiPista} para ver una pista._`}` }, { quoted: m })
    if (enviado?.key?.id) actual.mensajes.add(enviado.key.id)
    return
  }
  if (preparando.has(m.chat)) return m.reply('_Ya estoy buscando un personaje, espera._ ⏳')

  const tema = args[0] ? temaDe(args.join(' ')) : null
  if (args[0] && !tema) return m.reply(opciones(usedPrefix))

  preparando.add(m.chat)
  let p
  try {
    await m.espera()
    p = await elegir(m.chat, tema)
  } finally {
    preparando.delete(m.chat)
  }
  if (!p) return m.reply(global.messages.error)

  const { pregunta, emoji } = temas[p.tema]
  const juego = {
    ...p,
    respuestas: [p.titulo, ...(p.acepta || [])].map(r => sinRelleno(limpiar(r))),
    pista: null, mensajes: new Set(), origen: m
  }
  try {
    const enviado = await conn.sendMessage(m.chat, {
      image: p.foto,
      caption: `_*${pregunta}*_ ${emoji}\n\n- _Tienen *${tiempoLimite / 1000}* segundos para responder._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`
    }, { quoted: m })
    if (enviado?.key?.id) juego.mensajes.add(enviado.key.id)
  } catch (e) {
    console.error('❌ personaje:', e.message)
    await m.reply(global.messages.error)
    return false
  }

  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    conn.sendMessage(m.chat, { image: juego.nitida, caption: `- _¡Se acabó el tiempo! Nadie lo adivinó._ ⏰\n- _Era *${juego.personaje}* de *${juego.titulo}*._ ${emoji}` }, { quoted: m }).catch(e => console.error('❌ personaje:', e.message))
  }, tiempoLimite)
  activos.set(m.chat, juego)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    juego.pista = huecos(juego.titulo)
    const enviado = await conn.sendMessage(m.chat, { image: juego.fotoPista, caption: `- _Pista: *${juego.pista}*_ 💡\n- _El personaje es *${juego.personaje}*._ 👤\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙` }, { quoted: juego.origen })
    if (enviado?.key?.id) juego.mensajes.add(enviado.key.id)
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
    image: juego.nitida,
    caption: `- _*¡${tag(m.sender)}* acertó! Era *${juego.personaje}* de *${juego.titulo}*._ 🎉\n${premio}`,
    mentions: [m.sender]
  }, { quoted: m })
  return true
}

handler.command = ['personaje', 'character', 'adivinapersonaje']
handler.exp = 0

export default handler
