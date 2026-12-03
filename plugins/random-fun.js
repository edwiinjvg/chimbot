import sharp from 'sharp'
import { getJson, lolhuman, hayLolhuman } from '../lib/helpers/http.js'
import { createSticker, autorSticker } from '../lib/sticker.js'

const pickRandom = list => list[Math.floor(Math.random() * list.length)]

const jsonBase = 'https://raw.githubusercontent.com/davidprospero123/api-anime/main/BOT-JSON'

const esImagen = x => x && (/^image\//.test(x.mimetype || '') || x.mtype === 'stickerMessage')
const escaparXml = t => t.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]))

function partirLineas(texto, maxCaracteres) {
  const lineas = []
  let actual = ''
  for (const palabra of texto.split(/\s+/)) {
    const junto = actual ? `${actual} ${palabra}` : palabra
    if (junto.length > maxCaracteres && actual) {
      lineas.push(actual)
      actual = palabra
    } else {
      actual = junto
    }
  }
  if (actual) lineas.push(actual)
  return lineas
}

async function hacerMeme(imagen, arriba, abajo) {
  const base = await sharp(imagen).rotate().resize(800, 800, { fit: 'inside' }).png().toBuffer()
  const { width, height } = await sharp(base).metadata()
  const bloque = (texto, enAbajo) => {
    if (!texto) return []
    let size = Math.round(width / 9)
    let lineas = partirLineas(texto.toUpperCase(), Math.max(6, Math.floor(width / (size * 0.62))))
    while (lineas.length > 3 && size > 20) {
      size -= 4
      lineas = partirLineas(texto.toUpperCase(), Math.max(6, Math.floor(width / (size * 0.62))))
    }
    const alto = size * 1.08
    const y0 = enAbajo ? height - Math.round(size * 0.35) - alto * (lineas.length - 1) : size + Math.round(size * 0.15)
    return lineas.map((l, i) => ({ texto: escaparXml(l), y: (y0 + i * alto).toFixed(1), size }))
  }
  const textos = [...bloque(arriba, false), ...bloque(abajo, true)]
  const capa = (estilo) => textos.map(t => `<text x="${width / 2}" y="${t.y}" font-size="${t.size}" ${estilo(t.size)}>${t.texto}</text>`).join('')
  const svg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<g text-anchor="middle" font-family="Impact, Anton, 'Arial Black', Arial, sans-serif" font-weight="900">` +
    capa(s => `fill="#000000" stroke="#000000" stroke-width="${(s / 7).toFixed(1)}" stroke-linejoin="round"`) +
    capa(() => 'fill="#ffffff"') +
    '</g></svg>'
  )
  return sharp(base).composite([{ input: svg }]).jpeg({ quality: 92 }).toBuffer()
}

async function meme(conn, m, { text, command, usedPrefix, user }) {
  const src = esImagen(m) ? m : esImagen(m.quoted) ? m.quoted : null
  const [arriba = '', abajo = ''] = (text || '').split('|').map(t => t.trim())
  if (!src || (!arriba && !abajo)) {
    await m.reply(`_Responde a una imagen con *${usedPrefix + command} texto de arriba | texto de abajo*_ 🖼️`)
    return false
  }
  if (arriba.length + abajo.length > 120) {
    await m.reply('_El texto del meme no puede pasar de *120* caracteres._')
    return false
  }
  const imagen = await hacerMeme(await src.download(), arriba, abajo)
  if (command === 'smeme') {
    const sticker = await createSticker(imagen, autorSticker(m, user))
    return conn.sendMessage(m.chat, { sticker }, { quoted: m })
  }
  return conn.sendMessage(m.chat, { image: imagen }, { quoted: m })
}

async function parejaDePerfil(conn, m) {
  if (!hayLolhuman()) {
    await m.reply('_Este comando todavía no está configurado._')
    return false
  }
  const { male, female } = await lolhuman('random/ppcouple')
  await conn.sendMessage(m.chat, { image: { url: male }, caption: '_Para él_ 👦' }, { quoted: m })
  await conn.sendMessage(m.chat, { image: { url: female }, caption: '_Para ella_ 👧' }, { quoted: m })
}

let handler = async (m, { conn, command, text, usedPrefix, user }) => {
  await m.espera()
  try {
    if (command === 'smeme' || (['meme', 'momo'].includes(command) && (text || '').trim())) {
      return await meme(conn, m, { text, command, usedPrefix, user })
    }

    if (['ppcouple', 'ppcp', 'fotospareja'].includes(command)) return await parejaDePerfil(conn, m)

    if (['meme', 'momo'].includes(command)) {
      const res = await getJson('https://g-mini-ia.vercel.app/api/meme')
      if (!res.url) {
        await m.reply('_No se pudo obtener el meme._')
        return false
      }
      return conn.sendMessage(m.chat, { image: { url: res.url } }, { quoted: m })
    }

    if (['cristiano', 'ronaldo', 'cr7'].includes(command)) {
      const lista = await getJson(`${jsonBase}/CristianoRonaldo.json`)
      return conn.sendMessage(m.chat, { image: { url: pickRandom(lista) } }, { quoted: m })
    }

    const lista = await getJson(`${jsonBase}/Messi.json`)
    return conn.sendMessage(m.chat, { image: { url: pickRandom(lista) }, caption: '🐐' }, { quoted: m })
  } catch (e) {
    console.error(e)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['meme', 'momo', 'smeme', 'ppcouple', 'ppcp', 'fotospareja', 'cristiano', 'ronaldo', 'cr7', 'messi']

export default handler
