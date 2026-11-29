// Peticiones HTTP con el fetch nativo de Node (sin axios ni node-fetch)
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
