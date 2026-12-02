const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36'

export async function http(url, { timeout = 30_000, headers, ...opts } = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'User-Agent': userAgent, ...headers },
    signal: AbortSignal.timeout(timeout)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

export const getJson = async (url, opts) => (await http(url, opts)).json()
export const getText = async (url, opts) => (await http(url, opts)).text()
export const getBuffer = async (url, opts) => Buffer.from(await (await http(url, opts)).arrayBuffer())

const tiempoMaximo = 2 * 60_000

async function catbox(buffer, nombre, mime) {
  const form = new FormData()
  form.append('reqtype', 'fileupload')
  form.append('fileToUpload', new Blob([buffer], { type: mime }), nombre)
  const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form, signal: AbortSignal.timeout(tiempoMaximo) })
  const url = (await res.text()).trim()
  if (!res.ok || !/^https?:\/\//.test(url)) throw new Error(`catbox: ${res.status} ${url.slice(0, 100)}`)
  return url
}

async function uguu(buffer, nombre, mime) {
  const form = new FormData()
  form.append('files[]', new Blob([buffer], { type: mime }), nombre)
  const res = await fetch('https://uguu.se/upload', { method: 'POST', body: form, signal: AbortSignal.timeout(tiempoMaximo) })
  const json = await res.json()
  const url = json?.files?.[0]?.url
  if (!res.ok || !url) throw new Error(`uguu: ${res.status}`)
  return url
}

export async function subirArchivo(buffer, nombre, mime = 'application/octet-stream') {
  try {
    return { url: await catbox(buffer, nombre, mime), temporal: false }
  } catch (e) {
    console.error('❌ subida a catbox falló, probando uguu:', e.message)
    return { url: await uguu(buffer, nombre, mime), temporal: true }
  }
}
