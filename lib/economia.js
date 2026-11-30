// Economía del bot: todos los valores en un solo lugar.
// Los rangos [mín, máx] se eligen al azar entre esos dos números.
// Si quieres que algo dé más o menos, cambia el número aquí y reinicia el bot.

const minuto = 60 * 1000
const hora = 60 * minuto

export const economia = {
  // Lo que recibe alguien la primera vez que se registra
  registro: { monedas: 500, diamantes: 10 },

  // Comandos con tiempo de espera
  daily: { monedas: [300, 500], diamantes: [2, 4], exp: [100, 150], espera: 24 * hora },
  work: { monedas: [60, 120], exp: [15, 25], espera: 1 * hora },
  mine: { monedas: [80, 160], exp: [20, 30], espera: 2 * hora },
  mine2: { exp: [50, 90], espera: 2 * hora },      // .minexp: solo XP
  mine3: { diamantes: [1, 2], espera: 3 * hora },  // .minedi: solo diamantes

  // Robar: solo se roban monedas en mano (las del banco están a salvo)
  rob: {
    probabilidad: 0.40,        // 40% de que salga bien
    porcentaje: [0.05, 0.15],  // se lleva entre el 5% y el 15% de lo que la víctima tenga en mano
    maximo: 600,               // nunca más de esto por robo
    minimoVictima: 300,        // a alguien con menos de esto no se le puede robar
    multa: [150, 300],         // si falla, le paga esto a la víctima
    exp: 15,
    espera: 3 * hora
  },

  // Banco y transferencias
  banco: { minimo: 200, comision: 0.05 },                // 5% al guardar, retirar es gratis
  transferMonedas: { minimo: 100, comision: 0.05 },      // 5% (los diamantes no se pueden transferir)

  // Casino (.cf .ruleta .dado .ppt .jackpot y retos entre usuarios)
  apuestaMinima: 100,

  // Juegos
  acertijo: { monedas: 60 },  // con pista, la mitad

  // Tres en raya (.ttt)
  ttt: {
    apuestaMinima: 100,   // al retar a otro usuario (la apuesta es opcional)
    turno: 1 * minuto,       // tiempo para jugar cada turno; si se pasa, pierde la partida
    botEspera: 15 * minuto,  // contra el bot solo se gana premio una vez cada tanto
    expBot: 5,            // XP por ganarle al bot
    bot: {                // monedas por ganarle al bot según el nivel (empatar no da nada; a "imposible" no se le puede ganar)
      facil: 15,
      normal: 50,
      imposible: 150
    }
  },

  // XP
  expComando: 2,     // por usar cualquier comando
  expApuesta: 5,     // por cada apuesta en el casino
  expRetoGanado: 10, // por ganar un reto o duelo contra otro jugador

  // Niveles: XP para pasar del nivel N al siguiente = base + factor × N²
  nivel: {
    base: 150,
    factor: 30,
    monedasPorNivel: 50,  // al subir al nivel N se ganan 50 × N monedas
    diamantes: 1,         // diamantes por subir de nivel...
    diamantesCada5: 3     // ...y en los niveles 5, 10, 15... se ganan estos en vez de 1
  }
}

// Diamantes que cuesta cada comando. Se cobran antes de usarlo y se devuelven si falla.
export const precios = {
  descarga: 1,      // .tt .ig .fb .x .sc .mf .igstory .ttstory .apk .play .yts (audio) y .pin con link
  videoYoutube: 3,  // .play2 .yts2 (video de YouTube)
  nsfw: 1,          // fotos +18 (se cobran solo si la foto se envió)
  iaImagen: 2       // .iaimg
}

const plural = n => n === 1 ? '' : 's'

// Mensaje que sale después de un comando que cobró diamantes
export const mensajeCobro = (precio, quedan) =>
  `- _Se ${precio === 1 ? 'cobró' : 'cobraron'} *${precio}* diamante${plural(precio)}, te quedan *${quedan}*._ 💎`

// Mensaje cuando no le alcanzan los diamantes
export function mensajeSinDiamantes(precio, user, p = '.') {
  const lineas = [`- _Necesitas *${precio}* diamante${plural(precio)} para usar este comando y tienes *${user.diamonds}*._ 💎`]
  lineas.push(user.registered
    ? `- _Consigue más con *${p}daily*, *${p}minedi* o subiendo de nivel._`
    : `- _Regístrate con *${p}reg* para recibir tus primeros diamantes._`)
  return lineas.join('\n')
}

// Precio de un plugin: handler.diamonds puede ser un número o una función (m, { text, args, command }) => número
export const precioDe = (plugin, m, ctx) =>
  (typeof plugin.diamonds === 'function' ? plugin.diamonds(m, ctx) : plugin.diamonds) || 0

// Para los descargadores: cobra solo si escribieron algo (sin texto solo se muestra cómo se usa)
export const siHayTexto = precio => (m, { text }) => text?.trim() ? precio : 0

// Número al azar entre [mín, máx] (o el número tal cual si no es un rango)
export const azar = v => Array.isArray(v) ? Math.floor(Math.random() * (v[1] - v[0] + 1)) + v[0] : v

// Cobra { coins, diamonds }. Devuelve un mensaje de error o null.
export function processEconomy(user, cobro, p = '.') {
  if (cobro.coins && user.coins < cobro.coins) {
    return `- _Necesitas *${cobro.coins}* monedas para usar este comando y tienes *${user.coins}*._ 🪙`
  }
  if (cobro.diamonds && user.diamonds < cobro.diamonds) return mensajeSinDiamantes(cobro.diamonds, user, p)

  if (cobro.coins) user.coins -= cobro.coins
  if (cobro.diamonds) user.diamonds -= cobro.diamonds
  return null
}

// Devuelve lo cobrado cuando el comando falla o no se llegó a ejecutar
export function refund(user, cobro) {
  if (cobro.coins) user.coins += cobro.coins
  if (cobro.diamonds) user.diamonds += cobro.diamonds
}
