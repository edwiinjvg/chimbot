import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const DATA_DIR = fileURLToPath(new URL('../../storage/data/', import.meta.url))
const cache = new Map() // nombre -> { mtime, datos }

// Lee storage/data/<nombre>.json. Si editas el archivo, el bot toma los cambios solo,
// sin reiniciar. Si el JSON tiene un error, avisa en la terminal y sigue usando la versión anterior.
export function leerDatos(nombre, porDefecto = []) {
  const archivo = path.join(DATA_DIR, `${nombre}.json`)
  try {
    const mtime = fs.statSync(archivo).mtimeMs
    const hit = cache.get(nombre)
    if (hit && hit.mtime === mtime) return hit.datos

    const datos = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    cache.set(nombre, { mtime, datos })
    return datos
  } catch (e) {
    console.error(`❌ No se pudo leer storage/data/${nombre}.json:`, e.message)
    return cache.get(nombre)?.datos ?? porDefecto
  }
}

// Elige un elemento al azar sin repetir los que salieron hace poco en ese chat
const recientes = new Map() // clave -> índices usados

export function elegirSinRepetir(clave, lista) {
  if (!lista.length) return null
  if (lista.length === 1) return lista[0] // con uno solo no hay a dónde cambiar
  const usados = (recientes.get(clave) ?? []).filter(i => i < lista.length)
  const libres = lista.map((_, i) => i).filter(i => !usados.includes(i))
  const i = libres[Math.floor(Math.random() * libres.length)]
  recientes.set(clave, [...usados, i].slice(-Math.floor(lista.length / 2)))
  return lista[i]
}