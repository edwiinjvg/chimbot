const minuto = 60 * 1000
const hora = 60 * minuto

export const economia = {
  registro: { monedas: 500, diamantes: 10 },

  daily: { monedas: [300, 500], diamantes: [2, 4], exp: [100, 150], espera: 24 * hora },
  work: { monedas: [60, 120], exp: [15, 25], espera: 1 * hora },
  mine: { monedas: [80, 160], exp: [20, 30], espera: 2 * hora },
  mine2: { exp: [50, 90], espera: 2 * hora },
  mine3: { diamantes: [1, 2], espera: 3 * hora },

  rob: {
    probabilidad: 0.40,
    porcentaje: [0.05, 0.15],
    maximo: 600,
    minimoVictima: 300,
    multa: [150, 300],
    exp: 15,
    espera: 3 * hora
  },

  banco: { minimo: 200, comision: 0.05 },
  transferMonedas: { minimo: 100, comision: 0.05 },

  apuestaMinima: 100,

  acertijo: { monedas: 60 },

  ttt: {
    apuestaMinima: 100,
    turno: 1 * minuto,
    botEspera: 15 * minuto,
    expBot: 5,
    bot: {
      facil: 15,
      normal: 50,
      imposible: 150
    }
  },

  expComando: 2,
  expApuesta: 5,
  expRetoGanado: 10,

  nivel: {
    base: 150,
    factor: 30,
    monedasPorNivel: 50,
    diamantes: 1,
    diamantesCada5: 3
  }
}

export const precios = {
  descarga: 1,
  videoYoutube: 3,
  nsfw: 1,
  iaImagen: 2
}

const plural = n => n === 1 ? '' : 's'

export const mensajeCobro = (precio, quedan) =>
  `- _Se ${precio === 1 ? 'cobró' : 'cobraron'} *${precio}* diamante${plural(precio)}, te quedan *${quedan}*._ 💎`

export function mensajeSinDiamantes(precio, user, p = '.') {
  const lineas = [`- _Necesitas *${precio}* diamante${plural(precio)} para usar este comando y tienes *${user.diamonds}*._ 💎`]
  lineas.push(user.registered
    ? `- _Consigue más con *${p}daily*, *${p}minedi* o subiendo de nivel._`
    : `- _Regístrate con *${p}reg* para recibir tus primeros diamantes._`)
  return lineas.join('\n')
}

export const precioDe = (plugin, m, ctx) =>
  (typeof plugin.diamonds === 'function' ? plugin.diamonds(m, ctx) : plugin.diamonds) || 0

export const siHayTexto = precio => (m, { text }) => text?.trim() ? precio : 0

export const azar = v => Array.isArray(v) ? Math.floor(Math.random() * (v[1] - v[0] + 1)) + v[0] : v

export function processEconomy(user, cobro, p = '.') {
  if (cobro.coins && user.coins < cobro.coins) {
    return `- _Necesitas *${cobro.coins}* monedas para usar este comando y tienes *${user.coins}*._ 🪙`
  }
  if (cobro.diamonds && user.diamonds < cobro.diamonds) return mensajeSinDiamantes(cobro.diamonds, user, p)

  if (cobro.coins) user.coins -= cobro.coins
  if (cobro.diamonds) user.diamonds -= cobro.diamonds
  return null
}

export function refund(user, cobro) {
  if (cobro.coins) user.coins += cobro.coins
  if (cobro.diamonds) user.diamonds += cobro.diamonds
}
