// Caja de los mensajes (╭━ título ┃━ líneas ╰━). Sin título si es null; una línea igual a separador dibuja una raya.
export const separador = '──'

export function caja(titulo, lineas = [], ancho = 16) {
  const raya = '━'.repeat(ancho)
  const cuerpo = lineas.map(l => (l === separador ? `┃${raya}` : `┃${l}`))
  const arriba = titulo == null
    ? [`╭${raya}`]
    : [`╭${raya}`, `┃${titulo}`, ...(lineas.length ? [`┃${raya}`] : [])]
  return [...arriba, ...cuerpo, `╰${raya}`].join('\n')
}

// Líneas de resultado y saldo de las apuestas
export function lineaResultado(apuesta, premio) {
  const neto = premio - apuesta
  if (neto > 0) return `- _¡Ganaste *${neto}* monedas!_ 😸`
  if (neto < 0) return `- _¡Perdiste *${-neto}* monedas!_ 😿`
  return '- _¡Empate! Recuperas tu apuesta_ 😐'
}

export const lineaSaldo = saldo => `- _Saldo actual: *${saldo}* monedas_ 💰`