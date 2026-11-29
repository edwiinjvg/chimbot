// --- DATOS PRIVADOS ---
// Los números (del bot y del owner) están en config.privado.js, que NO se sube a GitHub.
// Para crearlo: copia config.privado.example.js como config.privado.js y pon tus números.
let privado = {}
try {
  privado = (await import('./config.privado.js')).default ?? {}
} catch {
  console.warn('⚠️ Falta config.privado.js (copia config.privado.example.js y pon tus números). Sin él nadie es owner.')
}

// --- BOT ---
global.config = {
  bot: {
    name: 'Chimbot',
    version: '3.0.0',
    number: privado.botNumber ?? ''
  },
  // Un solo owner: { name, number }  |  Varios: [{ name, number }, ...]  (se configura en config.privado.js)
  // Opcional: lid: '...' si el bot no te reconoce como owner (el número de .lid; el bot intenta averiguarlo solo al conectarse)
  owner: privado.owner ?? { name: 'Owner', number: '' },
  prefixes: ['.', '!', '#', '/', '?', '*']
}

// --- MENSAJES ---
global.messages = {
  // Cuando un comando falla (lo usan el handler y los plugins)
  error: '_Ocurrió un error, inténtalo de nuevo._',

  // Respuestas de las reglas de los plugins (handler.group, handler.admin, ...)
  owner: '_¡Solo mi creador puede utilizar este comando!_',
  group: '_¡Este comando solo puede ser utilizado en grupos!_',
  private: '_¡Este comando solo puede ser utilizado en chats privados!_',
  admin: '_¡Este comando solo puede ser utilizado por administradores!_',
  botAdmin: '_¡Debo ser administrador para poder ejecutar este comando!_',
  registered: '_¡Debes estar registrado para utilizar este comando!_',
  nsfw: '_¡El contenido nsfw está desactivado en este grupo!_',
  antiprivate: '_¡Este bot no responde por privado!_'
}

// --- STICKERS ---
global.sticker = {
  packname: 'Chimbot',
  author: 'By Edwin'
}

// --- ALIAS GLOBALES (estilo GataBot, para escribir plugins más corto) ---
global.owner = [].concat(global.config.owner).map(o => o.number)
global.botName = global.config.bot.name
global.packname = global.sticker.packname
global.author = global.sticker.author
global.prefixes = global.config.prefixes
global.msg = global.messages
