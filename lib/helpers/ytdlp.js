import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const run = promisify(execFile)

// Descargas con yt-dlp (YouTube, TikTok, Facebook, Instagram...).
// Instalación en Windows: winget install yt-dlp.yt-dlp
// Si deja de funcionar: yt-dlp -U

const maxMb = 100 // WhatsApp no acepta archivos mucho más grandes

// Dónde está yt-dlp: YTDLP_PATH, la carpeta de winget o el PATH
function binario() {
  if (process.env.YTDLP_PATH) return process.env.YTDLP_PATH
  const winget = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages',
    'yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe', 'yt-dlp.exe')
  return fs.existsSync(winget) ? winget : 'yt-dlp'
}

const formatos = {
  // Audio: m4a tal cual (convertir a mp3 es más lento)
  audio: ['-f', 'bestaudio[ext=m4a]/bestaudio', '-x', '--audio-format', 'm4a'],

  // SoundCloud: nunca las vistas previas de 30 s de las canciones de pago (formatos "..._preview")
  audioCompleto: ['-f', 'bestaudio[format_id!*=preview]', '-x', '--audio-format', 'm4a'],

  // Video de YouTube: mp4 en H.264 hasta 480p (WhatsApp lo reproduce y no pesa tanto)
  videoYoutube: [
    '-f', 'bv*[vcodec^=avc1][height<=480]+ba[ext=m4a]/b[ext=mp4][height<=480]/bv*[height<=480]+ba/b',
    '--merge-output-format', 'mp4', '--recode-video', 'mp4'
  ],

  // Video de redes: H.264, porque algunos celulares no reproducen H.265
  video: [
    '-f', 'b[vcodec^=h264]/b[vcodec^=avc]/bv*[vcodec^=avc1]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b',
    '--merge-output-format', 'mp4', '--recode-video', 'mp4'
  ]
}

const campos = 'filepath,title,description,uploader,uploader_id,duration,view_count,like_count,comment_count,repost_count,thumbnail,playlist_index'

export const avisoPrivado = red =>
  `_Ese video es privado o ${red} pide iniciar sesión para verlo, así que no lo puedo descargar._ 🔒`

// Qué hay en el link sin descargar nada: [{ indice, video, foto }] (foto = link de la imagen en su mejor calidad).
// Las publicaciones de fotos no tienen formatos de video; su imagen viene como miniatura.
export async function contenido(url, { maximo = 10 } = {}) {
  try {
    const { stdout } = await run(binario(), [
      '-J', '--no-warnings', '--ignore-no-formats-error', '--playlist-items', `1:${maximo}`, url
    ], { timeout: 2 * 60_000, maxBuffer: 50 * 1024 * 1024, windowsHide: true })
    const info = JSON.parse(stdout)
    return (info.entries || [info]).map((e, i) => ({
      indice: e.playlist_index ?? i + 1,
      video: (e.formats || []).length > 0,
      foto: e.thumbnail || e.thumbnails?.at(-1)?.url
    }))
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('yt-dlp no está instalado (winget install yt-dlp.yt-dlp)')
    const error = new Error(e.stderr?.trim().split(/\r?\n/).pop() || e.message)
    error.privado = /logged-in|--cookies|login required|log in|private|empty media response/i.test(error.message)
    throw error
  }
}

// Resultados de una búsqueda o playlist con sus datos (sin descargar): [{ url, titulo, duracion, formatos }]
export async function resultados(url, { maximo = 5 } = {}) {
  const { stdout } = await run(binario(), ['-J', '--no-warnings', '--ignore-no-formats-error', '--playlist-items', `1:${maximo}`, url],
    { timeout: 2 * 60_000, maxBuffer: 50 * 1024 * 1024, windowsHide: true })
  const info = JSON.parse(stdout)
  return (info.entries || [info]).filter(Boolean).map(e => ({
    url: e.webpage_url || e.url,
    titulo: e.title,
    duracion: e.duration,
    formatos: (e.formats || []).map(f => f.format_id)
  }))
}

// Publicaciones con fotos y videos mezclados (Instagram, Twitter/X): devuelve [{ video, buffer }] en el orden de la publicación.
// Los videos se bajan con yt-dlp (una sola vez para todos); las fotos, directo del link que da yt-dlp.
export async function publicacion(url, { maximo = 10 } = {}) {
  const elementos = await contenido(url, { maximo })

  const videos = new Map()
  if (elementos.some(e => e.video)) {
    const varios = elementos.length > 1
    const archivos = await descargar(url, 'video', { varios, saltarFotos: elementos.some(e => !e.video) })
    archivos.forEach(({ buffer, info }, i) => videos.set(varios ? info.playlist_index ?? i + 1 : 1, buffer))
  }

  const resultado = []
  for (const e of elementos) {
    if (e.video && videos.has(e.indice)) resultado.push({ video: true, buffer: videos.get(e.indice) })
    else if (!e.video && e.foto) {
      const res = await fetch(e.foto, { signal: AbortSignal.timeout(60_000) })
      if (res.ok) resultado.push({ video: false, buffer: Buffer.from(await res.arrayBuffer()) })
    }
  }
  if (!resultado.length) throw new Error('no se pudo bajar ningún elemento')
  return resultado
}

// Descarga lo que haya en el link y devuelve [{ buffer, info }] (un elemento por archivo).
//   tipo: 'audio' | 'video' | 'videoYoutube'
//   varios: true para publicaciones con varios videos (carruseles de Instagram), máx. 10
//   saltarFotos: en carruseles con fotos y videos, baja solo los videos sin fallar por las fotos
export async function descargar(url, tipo = 'video', { varios = false, saltarFotos = false } = {}) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'ytdlp-'))
  try {
    const argumentos = [
      ...formatos[tipo],
      '-N', '4',
      ...(varios ? ['--playlist-items', '1:10'] : ['--no-playlist']),
      ...(saltarFotos ? ['--ignore-errors'] : []),
      '--no-warnings', '--no-progress',
      '--max-filesize', `${maxMb}M`,
      '-o', path.join(dir, '%(id)s.%(ext)s'),
      '--print', `after_move:%(.{${campos}})j`,
      url
    ]
    let stdout
    try {
      ({ stdout } = await run(binario(), argumentos, { timeout: 5 * 60_000, maxBuffer: 20 * 1024 * 1024, windowsHide: true }))
    } catch (e) {
      // Con saltarFotos, yt-dlp termina "con error" por las fotos aunque haya bajado los videos
      if (!saltarFotos || !e.stdout?.trim()) throw e
      stdout = e.stdout
    }

    const resultados = []
    for (const linea of stdout.trim().split(/\r?\n/)) {
      let info
      try { info = JSON.parse(linea) } catch { continue }
      if (!info.filepath || !fs.existsSync(info.filepath)) continue
      resultados.push({ buffer: await fs.promises.readFile(info.filepath), info })
    }
    if (!resultados.length) throw new Error(`no se generó ningún archivo (¿pesa más de ${maxMb} MB?)`)
    return resultados
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('yt-dlp no está instalado (winget install yt-dlp.yt-dlp)')
    const error = new Error(e.stderr?.trim().split(/\r?\n/).pop() || e.message)
    // Contenido privado o que pide iniciar sesión
    error.privado = /logged-in|--cookies|login required|log in|private|empty media response/i.test(error.message)
    throw error
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

// Audio de YouTube rápido: yt-dlp solo saca el link directo y el archivo se baja en 4 partes a la vez,
// porque YouTube limita la velocidad por conexión (~500 KB/s). Después ffmpeg lo arregla sin reconvertir.
const partes = 4
async function bajarParte(link, headers, desde, hasta) {
  let ultimo
  for (let intento = 0; intento < 3; intento++) {
    try {
      const res = await fetch(link, { headers: { ...headers, Range: `bytes=${desde}-${hasta}` }, signal: AbortSignal.timeout(60_000) })
      if (res.status !== 206) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length !== hasta - desde + 1) throw new Error('parte incompleta')
      return buf
    } catch (e) {
      ultimo = e
    }
  }
  throw ultimo
}

async function audioRapido(url) {
  const { stdout } = await run(binario(), [
    '-f', 'bestaudio[ext=m4a]', '--no-playlist', '--no-warnings',
    '--print', '%(urls)s\n%(filesize)s\n%(http_headers)j', url
  ], { timeout: 60_000, maxBuffer: 5 * 1024 * 1024, windowsHide: true })
  const [link, tam, headers] = stdout.trim().split(/\r?\n/)
  const total = Number(tam)
  if (!/^https?:/.test(link) || !total) throw new Error('sin link directo o sin tamaño')
  if (total > maxMb * 1024 * 1024) throw new Error(`pesa más de ${maxMb} MB`)

  const trozo = Math.ceil(total / partes)
  const bufs = await Promise.all(Array.from({ length: partes }, (_, i) =>
    bajarParte(link, JSON.parse(headers), i * trozo, Math.min(total, (i + 1) * trozo) - 1)))

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'audio-'))
  try {
    const entrada = path.join(dir, 'crudo.m4a')
    const salida = path.join(dir, 'audio.m4a')
    await fs.promises.writeFile(entrada, Buffer.concat(bufs))
    await run('ffmpeg', ['-y', '-i', entrada, '-c', 'copy', '-movflags', '+faststart', salida], { timeout: 60_000, windowsHide: true })
    return await fs.promises.readFile(salida)
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

export async function descargarYoutube(url, tipo = 'audio') {
  if (tipo === 'audio') {
    try {
      return await audioRapido(url)
    } catch (e) {
      // Si el modo rápido no funciona, se baja como antes (más lento pero seguro)
      if (e.code === 'ENOENT' && /yt-dlp/i.test(e.path || '')) throw new Error('yt-dlp no está instalado (winget install yt-dlp.yt-dlp)')
    }
  }
  const [archivo] = await descargar(url, tipo === 'audio' ? 'audio' : 'videoYoutube')
  return archivo.buffer
}
