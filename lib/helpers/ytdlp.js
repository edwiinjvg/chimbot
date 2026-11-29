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

const campos = 'filepath,title,description,uploader,uploader_id,duration,view_count,like_count,comment_count,repost_count,thumbnail'

export const avisoPrivado = red =>
  `_Ese video es privado o ${red} pide iniciar sesión para verlo, así que no lo puedo descargar._ 🔒`

// Descarga lo que haya en el link y devuelve [{ buffer, info }] (un elemento por archivo).
//   tipo: 'audio' | 'video' | 'videoYoutube'
//   varios: true para publicaciones con varios videos (carruseles de Instagram), máx. 10
export async function descargar(url, tipo = 'video', { varios = false } = {}) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'ytdlp-'))
  try {
    const { stdout } = await run(binario(), [
      ...formatos[tipo],
      '-N', '4',
      ...(varios ? ['--playlist-items', '1:10'] : ['--no-playlist']),
      '--no-warnings', '--no-progress',
      '--max-filesize', `${maxMb}M`,
      '-o', path.join(dir, '%(id)s.%(ext)s'),
      '--print', `after_move:%(.{${campos}})j`,
      url
    ], { timeout: 5 * 60_000, maxBuffer: 20 * 1024 * 1024, windowsHide: true })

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

export async function descargarYoutube(url, tipo = 'audio') {
  const [archivo] = await descargar(url, tipo === 'audio' ? 'audio' : 'videoYoutube')
  return archivo.buffer
}
