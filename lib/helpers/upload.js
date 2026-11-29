// Sube un archivo a un host gratis y devuelve el link (lo usa .tourl).
// 1) catbox.moe: el link es permanente (máx. 200 MB)
// 2) uguu.se (si catbox falla): el link dura 3 horas (máx. 128 MB)
// Son servicios de terceros: si uno deja de funcionar, se cambia aquí.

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

// Devuelve { url, temporal } (temporal = true si el link vence en 3 horas)
export async function subirArchivo(buffer, nombre, mime = 'application/octet-stream') {
  try {
    return { url: await catbox(buffer, nombre, mime), temporal: false }
  } catch (e) {
    console.error('❌ subida a catbox falló, probando uguu:', e.message)
    return { url: await uguu(buffer, nombre, mime), temporal: true }
  }
}
