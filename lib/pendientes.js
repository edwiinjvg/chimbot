// Cosas que esperan un .aceptar o un .rechazar del usuario (retos de apuesta, raspadita, ...).
// Cada una se registra con un nombre; si se registra otra vez con el mismo nombre, se reemplaza.
// Así .aceptar y .rechazar saben a quién pasarle el turno sin conocer cada juego.
//
// Un respondedor es: { tiene(jid), aceptar(sock, m, usedPrefix), rechazar(sock, m, usedPrefix) }
const respondedores = new Map()

export function registrarRespondedor(nombre, respondedor) {
  respondedores.set(nombre, respondedor)
}

// El primer respondedor que tenga algo pendiente para este usuario (o null)
export function pendienteDe(jid) {
  for (const r of respondedores.values()) {
    if (r.tiene(jid)) return r
  }
  return null
}