const ruido = [
  /^Closing session/,
  /^Opening session/,
  /^Removing old closed session/,
  /^Closing open session in favor/,
  /^Decrypted message with closed session/,
  /^Session already (closed|open)/,
  /^Migrating session/
]

for (const metodo of ['log', 'info', 'warn']) {
  const original = console[metodo].bind(console)
  console[metodo] = (...args) => {
    if (typeof args[0] === 'string' && ruido.some(r => r.test(args[0]))) return
    original(...args)
  }
}
