// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ GUÍA RÁPIDA ❱❱
// Lo único que tienes que llenar para empezar:
//   • config.bot.number  → el número del bot
//   • config.owner       → tu nombre y tu número
// Lo demás es opcional (las keys de IA, lolhuman, etc.); sin ellas esos comandos avisan que falta configurarlos.
// Los números van con indicativo y sin + (ej. 573001234567).
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ BOT ❱❱
global.config = {
  bot: {
    name: 'ChimBot',
    version: '3.0.0',
    number: '' // número del bot (se sugiere al vincular con código)
  },

  // Un solo owner: { name, number }  |  Varios: [{ name, number }, ...]
  // lid: solo si el bot no te reconoce como owner (sale con el comando .lid; el bot intenta averiguarlo solo al conectarse)
  owner: {
    name: 'Owner',
    number: '' // tu número
  },

  // Con cualquiera de estos se pueden usar los comandos
  prefixes: ['.', '!', '#', '/', '?', '*']
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ MENSAJES ❱❱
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
  adult: '_¡Este contenido es solo para mayores de 18 años!_',
  antiprivate: '_¡Este bot no responde por privado!_'
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ REACCIONES ❱❱
// Comandos que tardan: "wait" al empezar, y "success" o "error" al terminar
global.reacciones = {
  wait: '⏳',
  success: '✅',
  error: '❌'
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ IA (.ia .iavoz .crear) ❱❱
global.ia = {
  // Gemini: key gratis en https://aistudio.google.com/apikey (no la compartas con nadie)
  // Si un modelo falla o se le acaba la cuota del día, se prueba el siguiente
  key: '',
  modelos: ['gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-4-hydrogen'],

  // Groq: respaldo cuando Gemini no responde (opcional). Key gratis en https://console.groq.com/keys
  // No entiende imágenes: las preguntas con foto solo las responde Gemini
  groq: {
    key: '',
    modelos: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
  },

  // Cloudflare: imágenes con IA (.crear). Gratis en https://dash.cloudflare.com -> AI -> Workers AI -> Use REST API
  cloudflare: {
    cuenta: '', // Account ID
    token: ''
  }
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ LOLHUMAN (.igstory) ❱❱
// Key gratis en https://api.lolhuman.xyz (plan gratis: 10 pedidos al día en total)
global.lolhuman = {
  key: ''
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ STICKERS ❱❱
// Nombre del paquete y autor que salen en los stickers que hace el bot
global.sticker = {
  packname: 'ChimBot',
  author: 'By Edwin'
}
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •

// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
// ❰❰ ALIAS GLOBALES ❱❱
// No tocar: atajos para escribir los plugins más corto (salen de lo de arriba)
global.owner = [].concat(global.config.owner).map(o => o.number)
global.botName = global.config.bot.name
global.packname = global.sticker.packname
global.author = global.sticker.author
global.prefixes = global.config.prefixes
global.msg = global.messages
// • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • • •
