export const lineas = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
]

export const dificultades = ['facil', 'normal', 'imposible']

export const tableroVacio = () => Array(9).fill(null)
export const libres = t => t.flatMap((v, i) => (v ? [] : [i]))
export const lleno = t => libres(t).length === 0
export const otra = marca => (marca === 'X' ? 'O' : 'X')

export function ganador(t) {
  for (const linea of lineas) {
    const [a, b, c] = linea
    if (t[a] && t[a] === t[b] && t[a] === t[c]) return { marca: t[a], linea }
  }
  return null
}

const alAzar = arr => arr[Math.floor(Math.random() * arr.length)]

function casillaGanadora(t, marca) {
  for (const i of libres(t)) {
    t[i] = marca
    const gana = ganador(t)?.marca === marca
    t[i] = null
    if (gana) return i
  }
  return -1
}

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

  const valores = libre.map(i => {
    t[i] = marca
    const v = valor(t, otra(marca), marca, 1)
    t[i] = null
    return v
  })
  const mejor = Math.max(...valores)
  return alAzar(libre.filter((_, k) => valores[k] === mejor))
}