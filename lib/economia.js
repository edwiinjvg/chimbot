// ======================================================
// ECONOMÍA DEL BOT: todos los valores en un solo lugar
// ======================================================
// Los rangos [mín, máx] se eligen al azar entre esos dos números.
// Si quieres que algo dé más o menos, cambia el número aquí y reinicia el bot.

const minuto = 60 * 1000
const hora = 60 * minuto

export const economia = {
  // Lo que recibe alguien la primera vez que se registra
  registro: { monedas: 1000, diamantes: 3 },

  // Comandos con tiempo de espera
  daily: { monedas: [800, 1200], diamantes: [1, 3], exp: [100, 150], espera: 24 * hora },
  work: { monedas: [150, 300], exp: [15, 25], espera: 1 * hora },
  mine: { monedas: [200, 400], exp: [20, 30], espera: 2 * hora },
  mine2: { exp: [50, 90], espera: 2 * hora },      // .minexp: solo XP
  mine3: { diamantes: [1, 2], espera: 3 * hora },  // .minedi: solo diamantes

  // Robar: solo se roban monedas en mano (las del banco están a salvo)
  rob: {
    probabilidad: 0.45,        // 45% de que salga bien
    porcentaje: [0.10, 0.20],  // se lleva entre el 10% y el 20% de lo que la víctima tenga en mano
    maximo: 1500,              // nunca más de esto por robo
    minimoVictima: 500,        // a alguien con menos de esto no se le puede robar
    multa: [300, 600],         // si falla, le paga esto a la víctima
    exp: 15,
    espera: 3 * hora
  },

  // Banco y transferencias
  banco: { minimo: 500, comision: 0.05 },                // 5% al guardar, retirar es gratis
  transferMonedas: { minimo: 100, comision: 0.05 },      // 5% (los diamantes no se pueden transferir)

  // Juegos
  acertijo: { monedas: 150 },  // con pista, la mitad

  // Tres en raya (.ttt)
  ttt: {
    apuestaMinima: 250,   // al retar a otro usuario (la apuesta es opcional)
    turno: 1 * minuto,       // tiempo para jugar cada turno; si se pasa, pierde la partida
    botEspera: 10 * minuto,  // contra el bot solo se gana premio una vez cada tanto (para que no se abuse)
    expBot: 5,            // XP por ganarle al bot
    bot: {                // monedas por ganarle al bot según el nivel (empatar no da nada; a "imposible" no se le puede ganar)
      facil: 40,
      normal: 120,
      imposible: 300
    }
  },

  // Fotos +18 por categoría (.booty, .tetas, ...): se cobran solo si la foto se envió
  fotoNsfw: { diamantes: 2 },

  // XP
  expComando: 2,     // por usar cualquier comando
  expApuesta: 5,     // por cada apuesta en el casino
  expRetoGanado: 10, // por ganar un reto o duelo contra otro jugador

  // Niveles: XP para pasar del nivel N al siguiente = base + factor × N²
  nivel: {
    base: 150,
    factor: 30,
    monedasPorNivel: 200, // al subir al nivel N se ganan 200 × N monedas
    diamantes: 1,         // diamantes por subir de nivel...
    diamantesCada5: 3     // ...y en los niveles 5, 10, 15... se ganan estos en vez de 1
  }
}

// Número al azar entre [mín, máx] (o el número tal cual si no es un rango)
export const azar = v => Array.isArray(v) ? Math.floor(Math.random() * (v[1] - v[0] + 1)) + v[0] : v

// ======================================================
// COBRO DE COMANDOS (handler.coins / handler.diamonds de cada plugin)
// ======================================================
// Revisa y cobra el costo de un plugin.
// Devuelve un mensaje de error, o null si ya se cobró.
export function processEconomy(user, plugin) {
  if (plugin.coins && user.coins < plugin.coins) {
    return `_¡Te faltan (${plugin.coins}) monedas!_ 🪙`
  }

  if (plugin.diamonds && user.diamonds < plugin.diamonds) {
    return `_¡Te faltan (${plugin.diamonds}) diamantes!_ 💎`
  }

  if (plugin.coins) user.coins -= plugin.coins
  if (plugin.diamonds) user.diamonds -= plugin.diamonds

  return null
}

// Devuelve lo cobrado cuando el comando falla o no se llegó a ejecutar
export function refund(user, plugin) {
  if (plugin.coins) user.coins += plugin.coins
  if (plugin.diamonds) user.diamonds += plugin.diamonds
}