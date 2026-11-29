import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { leerDatos, elegirSinRepetir } from './data.js'
import { economia } from '../economia.js'

// Fotos +18 por categoría. Cada archivo de storage/data/nsfw/ es un comando:
//   nsfw-tetas.json   -> .tetas     (fotos reales: el comando se llama como el archivo)
//   hentai-bdsm.json  -> .bdsmh     (hentai: el comando lleva una "h" al final)
// Para agregar una categoría se pone otro archivo ahí (una lista de links de imágenes) y se reinicia el bot.
// Los archivos vacíos ([]) no se vuelven comandos hasta que tengan links (y se reinicie el bot).

const dirNsfw = fileURLToPath(new URL('../../storage/data/nsfw/', import.meta.url))
const intentos = 3 // si un link ya no funciona, se prueba con otro

// Nombres extra para las categorías: { alias: archivo }  (el archivo va sin ".json")
// Se reinicia el bot para que tomen efecto.
const aliasCategorias = {
  // --- fotos reales ---
  boobs: 'nsfw-boobs', pechos: 'nsfw-boobs', senos: 'nsfw-boobs', tetas: 'nsfw-boobs',
  pussy: 'nsfw-pussy', vagina: 'nsfw-pussy', cuca: 'nsfw-pussy', chocho: 'nsfw-pussy',
  penis: 'nsfw-pene', verga: 'nsfw-pene', pito: 'nsfw-pene', pene: 'nsfw-pene',
  culo: 'nsfw-ass', ass: 'nsfw-ass', nalgas: 'nsfw-ass', booty: 'nsfw-ass',
  porno: 'nsfw-porn', porn: 'nsfw-porn',
  sado: 'nsfw-bdsm', sadomaso: 'nsfw-bdsm', bdsm: 'nsfw-bdsm',
  leche: 'nsfw-cum', corrida: 'nsfw-cum', cum: 'nsfw-cum',
  pies: 'nsfw-foot', foot: 'nsfw-foot', 
  furry: 'nsfw-furry', furro: 'nsfw-furry',

  // --- hentai ---
  boobsh: 'hentai-boobs', pechosh: 'hentai-boobs', senosh: 'hentai-boobs', tetash: 'hentai-boobs',
  pussyh: 'hentai-pussy', vaginah: 'hentai-pussy', cucah: 'hentai-pussy', chochoh: 'hentai-pussy',
  bootyh: 'hentai-ass', culoh: 'hentai-ass', nalgash: 'hentai-ass', assh: 'hentai-ass',
  sadoh: 'hentai-bdsm', sadomasoh: 'hentai-bdsm', bdsmh: 'hentai-bdsm',
  lecheh: 'hentai-cum', corridah: 'hentai-cum', cumh: 'hentai-cum',
  lewdh: 'hentai-ecchi', ecchi: 'hentai-ecchi',
  piesh: 'hentai-foot', footh: 'hentai-foot',
  furryh: 'hentai-furry', furroh: 'hentai-furry',
}

// Comandos que ya son acciones con @usuario en game-nsfw.js: allí, si no mencionas a nadie, se manda la foto
export const compartidos = ['yuri', 'lesbianas', 'cum', 'leche']

// Nombre principal del comando de un archivo: hentai-ass -> "assh", nsfw-tetas -> "tetas"
const nombreBase = archivo =>
  archivo.startsWith('hentai-') ? `${archivo.slice('hentai-'.length)}h` : archivo.replace(/^nsfw-/, '')

// ¿El archivo tiene al menos un link? (los vacíos o con el JSON roto no se vuelven comandos ni salen en el menú)
function tieneLinks(archivo) {
  try {
    const datos = JSON.parse(fs.readFileSync(path.join(dirNsfw, `${archivo}.json`), 'utf8'))
    return Array.isArray(datos) && datos.length > 0
  } catch {
    return false
  }
}

// { comando: archivo } con todas las categorías que tienen fotos (nombres principales y aliases)
export function categorias() {
  let archivos = []
  try {
    archivos = fs.readdirSync(dirNsfw)
      .filter(f => /^(hentai|nsfw)-.+\.json$/.test(f))
      .map(f => f.slice(0, -5))
      .filter(tieneLinks)
  } catch {}
  const mapa = {}
  for (const a of archivos) mapa[nombreBase(a)] = a
  for (const [alias, a] of Object.entries(aliasCategorias)) if (archivos.includes(a)) mapa[alias] = a
  return mapa
}

// Comandos para el menú: una línea por archivo, con su nombre principal y sus aliases (ej. "booty | .culo | .ass")
export function comandosMenu(tipo) {
  const mapa = categorias()
  const archivos = [...new Set(Object.values(mapa))].filter(a => a.startsWith(`${tipo}-`))

  return archivos
    .map(a => ({ principal: nombreBase(a), aliases: Object.keys(mapa).filter(c => mapa[c] === a && c !== nombreBase(a)) }))
    .sort((x, y) => x.principal.localeCompare(y.principal))
    .map(({ principal, aliases }) => [principal, ...aliases.map(c => `.${c}`)].join(' | '))
}

const esVideo = url => /\.(mp4|webm|gif)(\?|$)/i.test(url)

// Manda una foto al azar de la categoría (sin repetir seguidas) y cobra los diamantes de economia.fotoNsfw solo si se envió. Devuelve false si no se pudo.
export async function enviarCategoria(conn, m, archivo, user, usedPrefix = '.') {
  const precio = economia.fotoNsfw.diamantes

  // Primero se revisa que la categoría tenga links, para no pedir diamantes por una vacía
  const links = leerDatos(path.join('nsfw', archivo), [])
  if (!links.length) {
    await m.reply('_Esa categoría está vacía._ 😴')
    return false
  }

  if (user.diamonds < precio) {
    await m.reply(`_Necesitas *${precio}* diamantes para ver una foto y tienes *${user.diamonds}*._\n- _Consigue más con *${usedPrefix}daily*, *${usedPrefix}minar3* o subiendo de nivel._ 💎`)
    return false
  }

  for (let i = 0; i < intentos; i++) {
    const url = elegirSinRepetir(`${archivo}:${m.chat}`, links)
    const caption = `- _Pagaste *${precio}* diamante${precio === 1 ? '' : 's'}, te quedan *${user.diamonds - precio}*._ 💎`
    try {
      // Normal, no "ver una vez": WhatsApp descarta en silencio las fotos para ver una vez que manda el bot
      await conn.sendMessage(m.chat, {
        ...(esVideo(url) ? { video: { url }, gifPlayback: true } : { image: { url } }),
        caption
      }, { quoted: m })
      user.diamonds -= precio
      return true
    } catch (e) {
      console.error(`❌ ${archivo}: link caído ${url} (${e.message})`)
    }
  }

  await m.reply('_No se pudo enviar la foto, no se te cobró nada._')
  return false
}
