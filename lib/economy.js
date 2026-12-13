const segundo = 1000
const minuto = 60 * segundo
const hora = 60 * minuto

export const economia = {
registro: { monedas: 500, diamantes: 10 },

hourly: { monedas: [40, 80], diamantes: [0, 1], exp: [15, 30], espera: 1 * hora },
daily: { monedas: [450, 750], diamantes: [3, 5], exp: [120, 180], espera: 24 * hora },
weekly: { monedas: [2500, 4000], diamantes: [15, 25], exp: [600, 900], espera: 7 * 24 * hora },
work: { monedas: [90, 170], exp: [20, 30], espera: 1 * hora },
mine: { monedas: [120, 240], exp: [25, 35], espera: 90 * minuto },
minedi: { diamantes: [2, 3], espera: 2 * hora },
minexp: { exp: [70, 120], espera: 90 * minuto },

rob: {
probabilidad: 0.7,
porcentaje: [0.08, 0.18],
maximo: 900,
minimoVictima: 300,
multa: [150, 300],
exp: 15,
espera: 2 * hora
},

banco: { minimo: 200, comision: 0.05 },
transferMonedas: { minimo: 100, comision: 0.05 },

apuestaMinima: 100,

acertijo: { monedas: 60 },
trivia: { monedas: 50 },
cancion: { monedas: 80 },
pelicula: { monedas: 70 },
personaje: { monedas: 70 },
bandera: { monedas: 60 },
mates: { facil: 30, normal: 60, dificil: 100 },
ahorcado: { monedas: 80 },
wordle: { monedas: [150, 120, 100, 80, 60, 40] },
sopa: { monedas: 20, extra: 40 },

ttt: {
apuestaMinima: 100,
turno: 1 * minuto,
botEspera: 15 * minuto,
expBot: 5,
bot: 50
},

uno: {
monedasPorJugador: 100,
apuestaMinima: 200,
exp: 60,
turno: minuto,
sala: 3 * minuto
},

encadenadas: {
monedasPorJugador: 50,
exp: 40,
primerTurno: 30 * segundo,
turnos: [15 * segundo, 12 * segundo, 10 * segundo],
sala: 3 * minuto
},

impostor: {
monedasImpostor: 300,
monedasInocentes: 100,
exp: 40,
turno: 45 * segundo,
voto: 45 * segundo,
sala: 3 * minuto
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

export const mensajeCobro = precio => `- _¡Pagaste *${precio}* diamante${plural(precio)}!_ 💎`
export const mensajeSinDiamantes = () => '- _¡Se agotaron tus diamantes!_ 💎'

export const mensajeCobroMonedas = precio => `- _¡Pagaste *${precio}* moneda${plural(precio)}!_ 🪙`
export const mensajeSinMonedas = () => '- _¡Se agotaron tus monedas!_ 🪙'

export const precioDe = (plugin, m, ctx) =>
(typeof plugin.diamonds === 'function' ? plugin.diamonds(m, ctx) : plugin.diamonds) || 0

export const siHayTexto = precio => (m, { text }) => text?.trim() ? precio : 0

export const azar = v => Array.isArray(v) ? Math.floor(Math.random() * (v[1] - v[0] + 1)) + v[0] : v

export function processEconomy(user, cobro, p = '.') {
if (cobro.coins && user.coins < cobro.coins) return mensajeSinMonedas()
if (cobro.diamonds && user.diamonds < cobro.diamonds) return mensajeSinDiamantes()

if (cobro.coins) user.coins -= cobro.coins
if (cobro.diamonds) user.diamonds -= cobro.diamonds
return null
}

export function refund(user, cobro) {
if (cobro.coins) user.coins += cobro.coins
if (cobro.diamonds) user.diamonds += cobro.diamonds
}
