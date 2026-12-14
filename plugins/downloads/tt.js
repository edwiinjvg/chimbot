import { precios, siHayTexto } from '../../lib/economy.js'
import { createRequire } from 'module'
import { descargar, avisoPrivado } from '../../lib/helpers/ytdlp.js'
import { getBuffer, getJson, lolhuman, hayLolhuman } from '../../lib/helpers/http.js'

const sharp = createRequire(import.meta.url)('sharp')
const maxFotos = 20

async function fotosTiktok(url) {
  const res = await getJson(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, { timeout: 30_000 })
  if (res.code !== 0) throw new Error(`tikwm: ${res.msg || 'sin respuesta'}`)
  return (res.data?.images || []).slice(0, maxFotos)
}

async function esDeFotos(url) {
  if (/\/photo\//.test(url)) return true
  if (!/\/\/(vt|vm)\.tiktok\.com\/|tiktok\.com\/t\//.test(url)) return false
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15_000) }).catch(() => null)
  return /\/photo\//.test(res?.url || '')
}

async function videoLolhuman(url) {
  if (!hayLolhuman()) return null
  const { link } = await lolhuman('tiktok', { url }, { timeout: 60_000 })
  return link ? getBuffer(link, { timeout: 120_000 }) : null
}

async function mandarFotos(conn, m, fotos) {
  for (const link of fotos) {
    const imagen = await sharp(await getBuffer(link)).jpeg({ quality: 92 }).toBuffer()
    await conn.sendMessage(m.chat, { image: imagen, caption: m.conCobro() }, { quoted: m })
  }
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const url = args[0] || ''
  if (!/^https?:\/\/\S*tiktok\.com\//i.test(url)) {
    await m.reply(`_Descarga videos o fotos de *TikTok* con *${usedPrefix + command} <link>*._ 📥`)
    return false
  }

  await m.espera()
  try {
    if (await esDeFotos(url)) {
      const fotos = await fotosTiktok(url)
      if (!fotos.length) throw new Error('la publicación no tiene fotos')
      await mandarFotos(conn, m, fotos)
      return
    }

    try {
      const [{ buffer }] = await descargar(url, 'video')
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption: m.conCobro() }, { quoted: m })
    } catch (e) {
      if (e.privado) throw e
      const video = await videoLolhuman(url).catch(() => null)
      if (video?.length) {
        await conn.sendMessage(m.chat, { video, mimetype: 'video/mp4', caption: m.conCobro() }, { quoted: m })
        return
      }
      const fotos = await fotosTiktok(url).catch(() => [])
      if (!fotos.length) throw e
      await mandarFotos(conn, m, fotos)
    }
  } catch (e) {
    console.error('❌ tiktok:', e.message)
    await m.reply(e.privado ? avisoPrivado('TikTok') : global.messages.error)
    return false
  }
}

handler.command = ['tiktok', 'tt']
handler.descarga = true
handler.diamonds = siHayTexto(precios.descarga)

export default handler
