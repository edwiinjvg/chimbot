// Lo que espera un .aceptar o .rechazar (retos, etc.): cada juego registra su respondedor.
// Un respondedor es: { tiene(jid), aceptar(sock, m, usedPrefix), rechazar(sock, m, usedPrefix) }
const respondedores = new Map()

export function registrarRespondedor(nombre, respondedor) {
  respondedores.set(nombre, respondedor)
}

export function pendienteDe(jid) {
  for (const r of respondedores.values()) {
    if (r.tiene(jid)) return r
  }
  return null
}