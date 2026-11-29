import { getBuffer } from './http.js'

// Voz de Google Translate: gratis, sin key y sin límite diario. La usan .tts y .iavoz
const tamTrozo = 200 // Google lee como mucho ~200 caracteres por petición

// Parte el texto en trozos de máx. tamTrozo caracteres sin cortar palabras
function trozos(texto) {
  const partes = []
  let actual = ''
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    if ((actual + ' ' + palabra).trim().length > tamTrozo) {
      if (actual) partes.push(actual)
      actual = palabra.slice(0, tamTrozo)
    } else {
      actual = (actual + ' ' + palabra).trim()
    }
  }
  if (actual) partes.push(actual)
  return partes
}

// Devuelve el mp3 (idioma: 'es', 'es-ES', 'en', ...)
export async function vozGoogle(texto, idioma = 'es') {
  const mp3 = []
  for (const parte of trozos(texto)) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${idioma}&q=${encodeURIComponent(parte)}`
    mp3.push(await getBuffer(url))
  }
  return Buffer.concat(mp3)
}
