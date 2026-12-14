const segundo = 1000
const minuto = 60 * segundo
const hora = 60 * minuto

export const economia = {
registro: { monedas: 750, diamantes: 15 },

hourly: { monedas: [100, 200], diamantes: [0, 2], exp: [15, 30], espera: 1 * hora },
daily: { monedas: [700, 1100], diamantes: [4, 7], exp: [120, 180], espera: 24 * hora },
weekly: { monedas: [4000, 6500], diamantes: [20, 35], exp: [600, 900], espera: 7 * 24 * hora },
work: { monedas: [175, 300], exp: [20, 30], espera: 1 * hora },
mine: { monedas: [200, 400], exp: [25, 35], espera: 90 * minuto },
minedi: { diamantes: [3, 5], espera: 2 * hora },
minexp: { exp: [70, 120], espera: 90 * minuto },

rob: {
probabilidad: 0.7,
porcentaje: [0.08, 0.18],
maximo: 1500,
minimoVictima: 400,
multa: [225, 450],
exp: 15,
espera: 2 * hora
},

banco: { minimo: 300, comision: 0.05 },
transferMonedas: { minimo: 200, comision: 0.05 },

apuestaMinima: 200,

acertijo: { monedas: 150 },
trivia: { monedas: 125 },
cancion: { monedas: 200 },
pelicula: { monedas: 150 },
personaje: { monedas: 150 },
bandera: { monedas: 125 },
mates: { facil: 75, normal: 125, dificil: 225 },
ahorcado: { monedas: 200 },
wordle: { monedas: [375, 300, 250, 200, 125, 100] },
sopa: { monedas: 60, extra: 150 },

ttt: {
premio: 200,
exp: 10,
turno: 1 * minuto
},

ppt: {
premio: 120
},

uno: {
monedasPorJugador: 200,
apuestaMinima: 300,
exp: 60,
turno: minuto,
sala: 3 * minuto
},

encadenadas: {
monedasPorJugador: 125,
exp: 40,
primerTurno: 30 * segundo,
turnos: [15 * segundo, 12 * segundo, 10 * segundo],
sala: 3 * minuto
},

impostor: {
monedasImpostor: 650,
monedasInocentes: 250,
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
monedasPorNivel: 100,
diamantes: 2,
diamantesCada5: 5
}
}

export const precios = {
descarga: 1,
videoYoutube: 3,
nsfw: 1,
iaImagen: 2
}

export const preciosMonedas = {
efecto: 50,
filtro: 50,
logo: 100,
audio: 50
}

const plural = n => n === 1 ? '' : 's'

export const mensajeCobro = precio => `- _¡Pagaste *${precio}* diamante${plural(precio)}!_ 💎`
export const mensajeSinDiamantes = () => '- _¡Se agotaron tus diamantes!_ 💎'

export const mensajeCobroMonedas = precio => `- _¡Pagaste *${precio}* moneda${plural(precio)}!_ 🪙`
export const mensajeSinMonedas = () => '- _¡Se agotaron tus monedas!_ 🪙'

export const precioDe = (plugin, m, ctx) =>
(typeof plugin.diamonds === 'function' ? plugin.diamonds(m, ctx) : plugin.diamonds) || 0

export const precioMonedasDe = (plugin, m, ctx) =>
(typeof plugin.coins === 'function' ? plugin.coins(m, ctx) : plugin.coins) || 0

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
