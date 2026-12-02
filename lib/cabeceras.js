import http from 'http'
import https from 'https'

const limite = 128 * 1024

function conLimite(args) {
  const i = args.findIndex(a => a && typeof a === 'object' && !(a instanceof URL))
  if (i >= 0) {
    if (args[i].maxHeaderSize === undefined) args[i] = { ...args[i], maxHeaderSize: limite }
    return args
  }
  args.splice(typeof args[0] === 'string' || args[0] instanceof URL ? 1 : 0, 0, { maxHeaderSize: limite })
  return args
}

for (const modulo of [http, https]) {
  for (const metodo of ['request', 'get']) {
    const original = modulo[metodo]
    modulo[metodo] = function (...args) {
      return original.apply(this, conLimite(args))
    }
  }
}
