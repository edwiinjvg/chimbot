// Reglas e inteligencia del tres en raya (sin dependencias, para poder probarlo solo).
// El tablero es un arreglo de 9 casillas: null, 'X' u 'O'. Posiciones:
//   0 1 2
//   3 4 5
//   6 7 8

export const LINEAS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // filas
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columnas
  [0, 4, 8], [2, 4, 6]             // diagonales
]

export const DIFICULTADES = ['facil', 'normal', 'imposible']

export const tableroVacio = () => Array(9).fill(null)
export const libres = t => t.flatMap((v, i) => (v ? [] : [i]))
export const lleno = t => libres(t).length === 0
export const otra = marca => (marca === 'X' ? 'O' : 'X')

// { marca, linea } si alguien ganó, o null
export function ganador(t) {
  for (const linea of LINEAS) {
    const [a, b, c] = linea
    if (t[a] && t[a] === t[b] && t[a] === t[c]) return { marca: t[a], linea }
  }
  return null
}

const alAzar = arr => arr[Math.floor(Math.random() * arr.length)]

// Casilla donde `marca` ganaría en este turno (o -1 si no hay)
function casillaGanadora(t, marca) {
  for (const i of libres(t)) {
    t[i] = marca
    const gana = ganador(t)?.marca === marca
    t[i] = null
    if (gana) return i
  }
  return -1
}

// Valor de una posición para `yo`: positivo si gana (y más cuanto antes), negativo si pierde, 0 si empata
function valor(t, turno, yo, profundidad) {
  const g = ganador(t)
  if (g) return g.marca === yo ? 10 - profundidad : profundidad - 10

  const libre = libres(t)
  if (!libre.length) return 0

  const valores = libre.map(i => {
    t[i] = turno
    const v = valor(t, otra(turno), yo, profundidad + 1)
    t[i] = null
    return v
  })
  return turno === yo ? Math.max(...valores) : Math.min(...valores)
}

// Jugada del bot (casilla 0-8) según el nivel:
//   facil:     al azar
//   normal:    gana si puede, bloquea si debe y, si no, al azar (se le puede ganar con una trampa)
//   imposible: minimax (nunca pierde; lo mejor que se le saca es un empate)
export function jugadaBot(tablero, marca, dificultad) {
  const t = [...tablero]
  const libre = libres(t)

  if (dificultad === 'facil') return alAzar(libre)

  if (dificultad === 'normal') {
    const gana = casillaGanadora(t, marca)
    if (gana >= 0) return gana
    const bloquea = casillaGanadora(t, otra(marca))
    if (bloquea >= 0) return bloquea
    return alAzar(libre)
  }

  // Imposible: entre las mejores jugadas elige una al azar, para que no sea siempre igual
  const valores = libre.map(i => {
    t[i] = marca
    const v = valor(t, otra(marca), marca, 1)
    t[i] = null
    return v
  })
  const mejor = Math.max(...valores)
  return alAzar(libre.filter((_, k) => valores[k] === mejor))
}