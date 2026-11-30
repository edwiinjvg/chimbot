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