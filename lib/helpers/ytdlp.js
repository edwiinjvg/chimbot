import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { fileURLToPath } from 'url'
import { mensajeCobro, mensajeSinDiamantes } from '../economy.js'
import { descargando, mensajeDescargando } from '../simple.js'

const run = promisify(execFile)

const maxMb = 100

function binario() {
  if (process.env.YTDLP_PATH) return process.env.YTDLP_PATH
  const winget = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages',
    'yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe', 'yt-dlp.exe')
  return fs.existsSync(winget) ? winget : 'yt-dlp'
}

const archivoCookies = fileURLToPath(new URL('../../youtube-cookies.txt', import.meta.url))
const cookies = () => fs.existsSync(archivoCookies) ? ['--cookies', archivoCookies] : []
const ytdlp = (argumentos, opciones) => run(binario(), ['--js-runtimes', 'node', ...cookies(), ...argumentos], opciones)

export const bloqueoYoutube = texto => /not a bot|sign in to confirm|too many requests|http error 429/i.test(texto || '')
export const avisoBloqueo = '_YouTube está bloqueando las descargas por ahora, inténtalo en un rato._ ⏳'

const formatos = {
  audio: ['-f', 'bestaudio[ext=m4a]/bestaudio', '-x', '--audio-format', 'm4a'],

  audioCompleto: ['-f', 'bestaudio[format_id!*=preview]', '-x', '--audio-format', 'm4a'],

  videoYoutube: [
    '-f', 'bv*[vcodec^=avc1][height<=480]+ba[ext=m4a]/b[ext=mp4][height<=480]/bv*[height<=480]+ba/b',
    '--merge-output-format', 'mp4', '--recode-video', 'mp4'
  ],

  video: [
    '-f', 'b[vcodec^=h264]/b[vcodec^=avc]/bv*[vcodec^=avc1]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b',
    '--merge-output-format', 'mp4', '--recode-video', 'mp4'
  ]
}

const campos = 'filepath,title,description,uploader,uploader_id,duration,view_count,like_count,comment_count,repost_count,thumbnail,playlist_index'

export const avisoPrivado = red =>
  `_Ese video es privado o ${red} pide iniciar sesión para verlo, así que no lo puedo descargar._ 🔒`

export async function contenido(url, { maximo = 10 } = {}) {
  try {
    const { stdout } = await ytdlp([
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
    error.bloqueo = bloqueoYoutube(error.message)
    error.privado = !error.bloqueo && /logged-in|--cookies|login required|log in|private|empty media response/i.test(error.message)
    throw error
  }
}

export async function resultados(url, { maximo = 5 } = {}) {
  const { stdout } = await ytdlp(['-J', '--no-warnings', '--ignore-no-formats-error', '--playlist-items', `1:${maximo}`, url],
    { timeout: 2 * 60_000, maxBuffer: 50 * 1024 * 1024, windowsHide: true })
  const info = JSON.parse(stdout)
  return (info.entries || [info]).filter(Boolean).map(e => ({
    url: e.webpage_url || e.url,
    titulo: e.title,
    duracion: e.duration,
    formatos: (e.formats || []).map(f => f.format_id)
  }))
}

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
      ({ stdout } = await ytdlp(argumentos, { timeout: 5 * 60_000, maxBuffer: 20 * 1024 * 1024, windowsHide: true }))
    } catch (e) {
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
    error.bloqueo = bloqueoYoutube(error.message)
    error.privado = !error.bloqueo && /logged-in|--cookies|login required|log in|private|empty media response/i.test(error.message)
    throw error
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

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
  const { stdout } = await ytdlp([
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

export async function fragmentoAudio(url, segundos) {
  const { stdout } = await ytdlp([
    '-f', 'bestaudio[ext=m4a]/bestaudio', '--no-playlist', '--no-warnings',
    '--print', '%(urls)s\n%(http_headers)j\n%(duration)s', url
  ], { timeout: 60_000, maxBuffer: 5 * 1024 * 1024, windowsHide: true })
  const [link, headers, duracion] = stdout.trim().split(/\r?\n/)
  if (!/^https?:/.test(link)) throw new Error('sin link directo')
  const inicio = Math.floor((Number(duracion) || 180) * 0.35)
  const cabeceras = Object.entries(JSON.parse(headers || '{}')).map(([k, v]) => `${k}: ${v}\r\n`).join('')

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'fragmento-'))
  const salida = path.join(dir, 'clip.ogg')
  const recortar = entrada => run('ffmpeg', [
    '-y', ...(entrada === link && cabeceras ? ['-headers', cabeceras] : []), '-ss', String(inicio), '-t', String(segundos), '-i', entrada,
    '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', salida
  ], { timeout: 90_000, windowsHide: true })
  try {
    try {
      await recortar(link)
    } catch {
      const completo = path.join(dir, 'completo.m4a')
      await fs.promises.writeFile(completo, await descargarYoutube(url, 'audio'))
      await recortar(completo)
    }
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
      if (e.code === 'ENOENT' && /yt-dlp/i.test(e.path || '')) throw new Error('yt-dlp no está instalado (winget install yt-dlp.yt-dlp)')
      const detalle = `${e.message} ${e.stderr || ''}`
      if (bloqueoYoutube(detalle)) throw Object.assign(new Error(detalle.split(/\r?\n/).find(l => bloqueoYoutube(l))?.trim() || 'YouTube bloqueó la descarga'), { bloqueo: true })
    }
  }
  const [archivo] = await descargar(url, tipo === 'audio' ? 'audio' : 'videoYoutube')
  return archivo.buffer
}

async function audioDeSoundcloud(video) {
  const busqueda = [video.artista, video.title].filter(Boolean).join(' ')
    .replace(/\(.*?\)|\[.*?\]|official|video|audio|lyrics?|letra/gi, ' ').replace(/\s+/g, ' ').trim()
  const lista = (await resultados(`scsearch5:${busqueda}`)).filter(r => r.url && r.formatos.some(f => !/preview/i.test(f)))
  const elegido = lista.find(r => video.seconds && Math.abs(r.duracion - video.seconds) <= 20) || lista[0]
  if (!elegido) throw new Error('la canción tampoco está completa en SoundCloud')
  const [archivo] = await descargar(elegido.url, 'audioCompleto')
  return archivo.buffer
}

async function descargarConRespaldo(video, isAudio) {
  try {
    return await descargarYoutube(video.url, isAudio ? 'audio' : 'video')
  } catch (e) {
    if (!isAudio || !(e.bloqueo || bloqueoYoutube(e.message))) throw e
    console.error('❌ YouTube bloqueó la descarga, probando con SoundCloud')
    try {
      return await audioDeSoundcloud(video)
    } catch (e2) {
      console.error('❌ soundcloud (respaldo):', e2.message)
      throw e
    }
  }
}

export const maxSegundos = 63 * 60

const pendientes = new Map()
const esperaConfirmacion = 60_000

const reaccionar = (conn, chat, key, emoji) => conn.sendMessage(chat, { react: { text: emoji, key } }).catch(() => {})

async function mandarArchivo(conn, chat, quoted, archivo, title, isAudio, caption = '') {
  if (isAudio) {
    await conn.sendMessage(chat, { audio: archivo, mimetype: 'audio/mp4', fileName: `${title}.m4a`, ptt: false }, { quoted })
  } else {
    await conn.sendMessage(chat, { video: archivo, mimetype: 'video/mp4', fileName: `${title}.mp4`, ...(caption ? { caption } : {}) }, { quoted })
  }
}

export async function enviarYoutube(conn, m, video, isAudio, { confirmar = false, cobro = null, fuente = 'YouTube' } = {}) {
  if (video.seconds > maxSegundos) {
    await m.reply('_El video supera el límite de duración permitido (63 minutos)._')
    return false
  }

  const title = video.title || 'YouTube'

  const descarga = !confirmar ? descargarConRespaldo(video, isAudio) : null
  descarga?.catch(() => {})

  const details = `
- _*Título:* ${title}_${video.artista ? `\n- _*Artista:* ${video.artista}_` : ''}
- _*Duración:* ${video.timestamp || 'Desconocida'}_
- _*Tipo:* ${isAudio ? 'Audio' : 'Video'}_
- _*Fuente:* ${fuente}_${confirmar ? `\n\n- _Reacciona con 👍 para descargar${isAudio ? 'la' : 'lo'}._` : ''}`.trim()

  const miniatura = video.thumbnail || video.image
  let enviado
  try {
    if (!miniatura) throw new Error('sin miniatura')
    enviado = await conn.sendMessage(m.chat, { image: { url: miniatura }, caption: details }, { quoted: m })
  } catch {
    enviado = await conn.sendMessage(m.chat, { text: details }, { quoted: m })
  }

  if (confirmar && enviado?.key?.id) {
    const id = enviado.key.id
    pendientes.set(id, {
      sender: m.sender, senderPn: m.pn?.(m.sender), chat: m.chat, quoted: m, clave: enviado.key,
      video, title, isAudio, descarga, cobro,
      timer: setTimeout(() => pendientes.delete(id), esperaConfirmacion).unref()
    })
    return true
  }

  await mandarArchivo(conn, m.chat, m, await descarga, title, isAudio, isAudio ? '' : m.conCobro?.())
  return true
}

export async function confirmarReaccion(conn, m) {
  if (m.mtype !== 'reactionMessage' || m.fromMe) return false
  const p = pendientes.get(m.msg?.key?.id)
  if (!p) return false
  if (m.sender !== p.sender && m.pn?.(m.sender) !== p.senderPn) return true
  if (!/^👍[\u{1F3FB}-\u{1F3FF}]?$/u.test(m.msg.text || '')) return true
  if (descargando.has(p.sender)) {
    await conn.sendMessage(p.chat, { text: mensajeDescargando }, { quoted: p.quoted }).catch(() => {})
    return true
  }

  clearTimeout(p.timer)
  pendientes.delete(m.msg.key.id)

  const c = p.cobro
  if (c) {
    if (c.user.diamonds < c.precio) {
      await conn.sendMessage(p.chat, { text: mensajeSinDiamantes(c.precio, c.user, c.usedPrefix) }, { quoted: p.quoted }).catch(() => {})
      return true
    }
    c.user.diamonds -= c.precio
  }

  await reaccionar(conn, p.chat, p.clave, global.reactions?.wait ?? '⏳')
  descargando.add(p.sender)
  try {
    const archivo = await (p.descarga ?? descargarConRespaldo(p.video, p.isAudio))
    const textoCobro = c ? mensajeCobro(c.precio, c.user.diamonds) : ''
    await mandarArchivo(conn, p.chat, p.quoted, archivo, p.title, p.isAudio, p.isAudio ? '' : textoCobro)
    await reaccionar(conn, p.chat, p.clave, global.reactions?.success ?? '✅')
    if (c && p.isAudio) await conn.sendMessage(p.chat, { text: textoCobro }, { quoted: p.quoted }).catch(() => {})
  } catch (e) {
    console.error('❌ youtube:', e.message)
    if (c) c.user.diamonds += c.precio
    await reaccionar(conn, p.chat, p.clave, global.reactions?.error ?? '❌')
    await conn.sendMessage(p.chat, { text: e.bloqueo || bloqueoYoutube(e.message) ? avisoBloqueo : global.messages.error }, { quoted: p.quoted }).catch(() => {})
  } finally {
    descargando.delete(p.sender)
  }
  return true
}
