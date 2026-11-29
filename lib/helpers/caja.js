// Caja de texto para los mensajes y menús:
//
//   ╭━━━━━━━━━━━━━━━━
//   ┃ título
//   ┃━━━━━━━━━━━━━━━━
//   ┃ líneas
//   ╰━━━━━━━━━━━━━━━━
//
// - Si `titulo` es null, la caja no lleva título ni la raya de debajo (solo las líneas).
// - Una línea igual a separador se dibuja como otra raya ┃━━━━ en medio de la caja.
// - Cada texto lleva sus propios espacios después de ┃; `ancho` es la cantidad de ━.
export const separador = '──'

export function caja(titulo, lineas = [], ancho = 16) {
  const raya = '━'.repeat(ancho)
  const cuerpo = lineas.map(l => (l === separador ? `┃${raya}` : `┃${l}`))
  const arriba = titulo == null
    ? [`╭${raya}`]
    : [`╭${raya}`, `┃${titulo}`, ...(lineas.length ? [`┃${raya}`] : [])]
  return [...arriba, ...cuerpo, `╰${raya}`].join('\n')
}

// Líneas con el puntito de WhatsApp ("- ") para el resultado y el saldo de las apuestas.
// Siempre se cuenta lo que cambió tu saldo: ganas (premio - apuesta) o pierdes (apuesta - premio).
export function lineaResultado(apuesta, premio) {
  const neto = premio - apuesta
  if (neto > 0) return `- _¡Ganaste *${neto}* monedas!_ 😸`
  if (neto < 0) return `- _¡Perdiste *${-neto}* monedas!_ 😿`
  return '- _¡Empate! Recuperas tu apuesta_ 😐'
}

export const lineaSaldo = saldo => `- _Saldo actual: *${saldo}* monedas_ 💰`