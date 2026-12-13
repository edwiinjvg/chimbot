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
  Videojuegos: { de: 'Videojuego', emoji: '🎮', alias: ['videojuegos', 'videojuego', 'juegos', 'juego', 'games', 'vj'] },
  Anime: { de: 'Anime', emoji: '🍥', alias: ['anime', 'animes'] },
  'Películas': { de: 'Película', emoji: '🎬', alias: ['peliculas', 'pelicula', 'pelis', 'peli', 'cine'] },
  Series: { de: 'Serie', emoji: '📺', alias: ['series', 'serie'] },
  Caricaturas: { de: 'Caricatura', emoji: '🎨', alias: ['caricaturas', 'caricatura', 'dibujos', 'cartoons', 'monitos'] }
}

const limpiar = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const sinRelleno = t => t.replace(/^(creo que |pues |obvio |seguro |ya se )?(es |son )?(de )?(el |la |los |las )?/, '').trim()
const huecos = titulo => titulo.split(' ').map(p => [...p].map((c, i) => i === 0 || !/[\p{L}\p{N}]/u.test(c) ? c : '_').join(' ')).join('   ')
const sueltas = ['el', 'la', 'los', 'las', 'de', 'del', 'y', 'senor', 'don', 'super', 'agente', 'the']
const nombresDe = p => {
  const completos = [p.personaje, ...(p.nombres || [])].map(n => sinRelleno(limpiar(n)))
  const palabras = limpiar(p.personaje).split(' ').filter(w => w.length >= 3 && !sueltas.includes(w))
  return [...new Set([...completos, ...palabras].filter(Boolean))]
}
const temaDe = arg => Object.keys(temas).find(t => temas[t].alias.includes(limpiar(arg)))

const difuminado = 22

async function prepararImagen(url) {
  const buffer = await getBuffer(url, { timeout: 20_000 })
  const plano = await sharp(buffer, { density: 150 }).flatten({ background: '#ffffff' }).toBuffer()
  const fondo = await sharp(plano).resize(720, 720, { fit: 'cover' }).blur(30).toBuffer()
  const frente = await sharp(plano).resize(720, 720, { fit: 'inside' }).toBuffer()
  const nitida = await sharp(fondo)
    .composite([{ input: frente, gravity: 'center' }])
    .jpeg({ quality: 88 })
    .toBuffer()
  const foto = await sharp(nitida).blur(difuminado).jpeg({ quality: 85 }).toBuffer()
  return { nitida, foto }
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

const borrar = (conn, j) => j.claves.splice(0).forEach(k => conn.sendMessage(k.remoteJid, { delete: k }).catch(() => {}))

let handler = async (m, { conn, args, usedPrefix }) => {
  if (activos.has(m.chat)) return m.reply('_Ya hay un personaje en juego, ¡adivinen!_ 👤')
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

  const { de, emoji } = temas[p.tema]
  const juego = {
    ...p,
    respuestas: nombresDe(p),
    pista: null, mensajes: new Set(), claves: [], origen: m
  }
  try {
    const enviado = await conn.sendMessage(m.chat, {
      image: p.foto,
      caption: `_*¿Cuál es el nombre de este personaje?*_ ${emoji}\n\n- _Categoría: *${de}*._\n- _Tienen *${tiempoLimite / 1000}* segundos._ ⏳\n- _Premio: *${premioBase}* monedas._ 🪙\n- _Reacciona con ${emojiPista} para ver una pista._`
    }, { quoted: m })
    if (enviado?.key?.id) {
      juego.mensajes.add(enviado.key.id)
      juego.claves.push(enviado.key)
    }
  } catch (e) {
    console.error('❌ personaje:', e.message)
    await m.reply(global.messages.error)
    return false
  }

  juego.timer = setTimeout(() => {
    if (activos.get(m.chat) !== juego) return
    activos.delete(m.chat)
    conn.sendMessage(m.chat, { image: juego.nitida, caption: `- _¡Se acabó el tiempo! Nadie lo adivinó._ ⏰\n- _Era *${juego.personaje}* de *${juego.titulo}*._ ${emoji}` }, { quoted: m }).catch(e => console.error('❌ personaje:', e.message)).finally(() => borrar(conn, juego))
  }, tiempoLimite)
  activos.set(m.chat, juego)
}

handler.before = async (m, { conn, user }) => {
  const juego = activos.get(m.chat)
  if (!juego || m.fromMe) return false

  if (m.mtype === 'reactionMessage') {
    if (!juego.mensajes.has(m.msg?.key?.id) || !m.msg?.text?.startsWith(emojiPista) || juego.pista) return false
    juego.pista = huecos(juego.personaje)
    const titulo = limpiar(juego.titulo).split(' ')
    const delata = juego.respuestas.some(r => r.split(' ').every(w => titulo.includes(w)))
    const origen = delata ? '' : `\n- _Es de *${juego.titulo}*._ ${temas[juego.tema].emoji}`
    await conn.sendMessage(m.chat, { text: `- _Pista: *${juego.pista}*_ 💡${origen}\n- _Ahora el premio es de *${Math.floor(premioBase / 2)}* monedas._ 🪙` }, { quoted: juego.origen })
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
  borrar(conn, juego)
  return true
}

handler.command = ['personaje', 'character', 'adivinapersonaje']
handler.exp = 0

export default handler
