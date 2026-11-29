import { getJson, getText } from '../lib/helpers/http.js'
import { sendMedias } from '../lib/helpers/media.js'

// Descarga un pin por su link
async function downloadPin(url) {
  const html = await getText(url)

  const video = html.match(/<script[^>]*data-test-id="video-snippet"[^>]*>([\s\S]*?)<\/script>/)
  if (video) {
    const json = JSON.parse(video[1])
    return { title: json.name, download: json.contentUrl }
  }

  const relay = html.match(/<script[^>]*data-relay-response="true"[^>]*>([\s\S]*?)<\/script>/)
  if (!relay) throw new Error('pin no encontrado')
  const pin = JSON.parse(relay[1]).response.data['v3GetPinQuery'].data
  return { title: pin.title, download: pin.imageLargeUrl }
}

// Busca imágenes en Pinterest
async function searchPins(query) {
  const q = encodeURIComponent(query)
  const data = encodeURIComponent(JSON.stringify({
    options: { query, scope: 'pins', rs: 'typed', source_url: `/search/pins/?q=${query}&rs=typed` },
    context: {}
  }))
  const link = `https://id.pinterest.com/resource/BaseSearchResource/get/?source_url=%2Fsearch%2Fpins%2F%3Fq%3D${q}%26rs%3Dtyped&data=${data}`

  const res = await getJson(link, {
    headers: {
      accept: 'application/json, text/javascript, */*; q=0.01',
      referer: 'https://id.pinterest.com/',
      'x-requested-with': 'XMLHttpRequest',
      'x-pinterest-pws-handler': 'www/index.js'
    }
  })

  return (res?.resource_response?.data?.results || [])
    .map(item => item.images?.orig?.url)
    .filter(Boolean)
}

const maxResultados = 5
const porDefecto = 4

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  if (!text) return m.reply(`- _Usa *${usedPrefix + command} <búsqueda> <1-5>*_\n- _El número es la cantidad de imágenes que quieres._`)

  await m.espera(text.includes('https://') ? undefined : '🔍')
  try {
    if (text.includes('https://')) {
      const pin = await downloadPin(args[0])
      const isVideo = pin.download.includes('.mp4')
      await conn.sendMessage(m.chat, { [isVideo ? 'video' : 'image']: { url: pin.download }, caption: pin.title || '' }, { quoted: m })
      return
    }

    // El número del 1 al 5 al final es la cantidad ("gatos 3"); otros números son parte de la búsqueda ("iphone 15")
    const [, busqueda, numero] = text.trim().match(/^(.*?)(?:\s+([1-5]))?$/)
    const cantidad = numero ? Number(numero) : porDefecto

    const results = await searchPins(busqueda)
    if (!results.length) {
      await m.reply(`_No encontré resultados para *${busqueda}*._`)
      return false
    }

    // Sin texto y sin citar el mensaje, para que WhatsApp las junte en un álbum (lo hace desde 4 seguidas)
    const medias = results.slice(0, Math.min(cantidad, maxResultados)).map(url => ({ type: 'image', url }))
    await sendMedias(conn, m.chat, medias)
  } catch (e) {
    console.error('❌ pinterest:', e)
    await m.reply(global.messages.error)
    return false
  }
}

handler.command = ['pinterest', 'pin']

export default handler
