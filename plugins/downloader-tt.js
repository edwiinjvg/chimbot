import { precios, siHayTexto } from '../lib/economia.js'
import { createRequire } from 'module'
import { descargar, avisoPrivado } from '../lib/helpers/ytdlp.js'
import { getBuffer, getJson } from '../lib/helpers/http.js'

const sharp = createRequire(import.meta.url)('sharp')
const maxFotos = 20

// Publicaciones de fotos: yt-dlp solo baja su música y TikTok no da las fotos sin su API con firmas,
// así que se usa tikwm.com (API pública y gratis de un tercero). Si deja de funcionar, se cambia aquí.
async function fotosTiktok(url) {
  const res = await getJson(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, { timeout: 30_000 })
  if (res.code !== 0) throw new Error(`tikwm: ${res.msg || 'sin respuesta'}`)
  return (res.data?.images || []).slice(0, maxFotos)
}

// Los links cortos (vt.tiktok.com, vm.tiktok.com) se abren para ver si son de fotos (/photo/) o de video
async function esDeFotos(url) {
  if (/\/photo\//.test(url)) return true
  if (!/\/\/(vt|vm)\.tiktok\.com\/|tiktok\.com\/t\//.test(url)) return false
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15_000) }).catch(() => null)
  return /\/photo\//.test(res?.url || '')
}

async function mandarFotos(conn, m, fotos) {
  for (const link of fotos) {
    // Se pasan a jpg por si vienen en webp o heic, para que WhatsApp las muestre bien
    const imagen = await sharp(await getBuffer(link)).jpeg({ quality: 92 }).toBuffer()
    await conn.sendMessage(m.chat, { image: imagen }, { quoted: m })
  }
}

// TikTok: videos con yt-dlp y publicaciones de fotos con tikwm
let handler = async (m, { conn, args }) => {
  const url = args[0] || ''
  if (!/^https?:\/\/\S*tiktok\.com\//i.test(url)) {
    await m.reply('_Ingresa el link del video o las fotos de TikTok que quieres descargar._')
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
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4' }, { quoted: m })
    } catch (e) {
      // Algunas publicaciones de fotos viejas tienen link de /video/: si yt-dlp no puede, se prueba como fotos
      if (e.privado) throw e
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
handler.diamonds = siHayTexto(precios.descarga)

export default handler
