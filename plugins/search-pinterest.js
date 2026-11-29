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

let handler = async (m, { conn, text, args }) => {
  if (!text) return m.reply('_Escribe lo que quieres buscar en Pinterest._')

  try {
    if (text.includes('https://')) {
      m.react('⌛')
      const pin = await downloadPin(args[0])
      const isVideo = pin.download.includes('.mp4')
      await conn.sendMessage(m.chat, { [isVideo ? 'video' : 'image']: { url: pin.download }, caption: pin.title || '' }, { quoted: m })
      return m.react('✅')
    }

    m.react('⌛')
    const results = await searchPins(text)
    if (!results.length) return m.reply(`_No encontré resultados para *${text}*._`)

    const medias = results.slice(0, 4).map((url, i) => ({
      type: 'image',
      url,
      caption: i === 0
        ? `◜ Pinterest Search ◞\n\n≡ 🔎 \`Búsqueda :\` "${text}"\n≡ 📄 \`Resultados :\` ${Math.min(4, results.length)}`
        : undefined
    }))

    await sendMedias(conn, m.chat, medias, m)
    m.react('✅')
  } catch (e) {
    console.error('❌ pinterest:', e)
    m.reply('Error al obtener imágenes de Pinterest:\n\n' + e.message)
  }
}

handler.help = ['pinterest <búsqueda o link>']
handler.tags = ['buscadores']
handler.command = ['pinterest', 'pin']

export default handler
