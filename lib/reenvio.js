const maxEnviados = 2000
const maxReintentos = 5000
const duracionReintento = 60 * 60_000

const enviados = new Map()
const reintentos = new Map()

function guardar(id, mensaje) {
  if (!id || !mensaje) return
  enviados.delete(id)
  enviados.set(id, mensaje)
  if (enviados.size > maxEnviados) enviados.delete(enviados.keys().next().value)
}

export const getMessage = async key => enviados.get(key?.id)

export function guardarLoQueEnvia(sock) {
  const enviar = sock.sendMessage
  sock.sendMessage = async (...args) => {
    const enviado = await enviar(...args)
    guardar(enviado?.key?.id, enviado?.message)
    return enviado
  }

  const retransmitir = sock.relayMessage
  sock.relayMessage = async (jid, mensaje, opciones) => {
    const id = await retransmitir(jid, mensaje, opciones)
    guardar(id, mensaje)
    return id
  }
}

export const contadorReintentos = {
  get: key => {
    const r = reintentos.get(key)
    if (r && Date.now() < r.hasta) return r.valor
    reintentos.delete(key)
  },
  set: (key, valor) => {
    reintentos.delete(key)
    reintentos.set(key, { valor, hasta: Date.now() + duracionReintento })
    if (reintentos.size > maxReintentos) reintentos.delete(reintentos.keys().next().value)
  },
  del: key => {
    reintentos.delete(key)
  },
  flushAll: () => {
    reintentos.clear()
  }
}
