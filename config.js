// --- BOT ---
// Pon aquí tus números, con indicativo y sin + (ej. 573001234567).
global.config = {
bot: {
name: 'ChimBot',
version: '3.0.0',
number: '' // número del bot (se sugiere al vincular con código)
},
// Un solo owner: { name, number }  |  Varios: [{ name, number }, ...]
// Opcional: lid: '...' si el bot no te reconoce como owner (sale con el comando .lid; el bot intenta averiguarlo solo al conectarse)
owner: {
name: 'Owner',
number: '' // tu número
},
prefixes: ['.', '!', '#', '/', '?', '*']
}

// --- MENSAJES ---
global.messages = {
error: '_Ocurrió un error, inténtalo de nuevo._',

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

// --- REACCIONES ---
// Comandos que tardan: "wait" al empezar, y "success" o "error" al terminar
global.reacciones = {
wait: '⏳',
success: '✅',
error: '❌'
}

// --- IA (.ia) ---
// Key gratis en https://aistudio.google.com/apikey (no la compartas con nadie)
// Si un modelo falla o se le acaba la cuota del día, se prueba el siguiente
global.ia = {
key: '',
modelos: ['gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-4-hydrogen'],

// Respaldo cuando Gemini no responde (opcional). Key gratis en https://console.groq.com/keys
// No entiende imágenes: las preguntas con foto solo las responde Gemini
groq: {
key: '',
modelos: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
},

// Imágenes con IA (.crear). Gratis en https://dash.cloudflare.com -> AI -> Workers AI -> Use REST API
cloudflare: {
cuenta: '', // Account ID
token: ''
}
}

// --- LOLHUMAN (.igstory) ---
// Key gratis en https://api.lolhuman.xyz (plan gratis: 10 pedidos al día en total)
global.lolhuman = {
key: ''
}

// --- STICKERS ---
// Lo que sale al tocar un sticker del bot. "grupo" solo existe si se pidió en un grupo, y "usuario" si alguien lo pidió (en los juegos no hay ninguno de los dos)
// cursiva('texto') pasa letras normales a 𝑛𝑒𝑔𝑟𝑖𝑡𝑎 𝑐𝑢𝑟𝑠𝑖𝑣𝑎
// author: vacío para que solo salga lo de packname
global.sticker = {
packname: ({ grupo, usuario, cursiva }) => [
grupo && `ᯓ 𝐆𝐫𝐮𝐩𝐨: ${grupo} 👥`,
usuario && `ᯓ 𝐏𝐞𝐝𝐢𝐝𝐨 𝐩𝐨𝐫: ${usuario} 👤`,
(grupo || usuario) && '',
`ᯓ 𝐁𝐨𝐭: ${cursiva(global.config.bot.name)}`,
`ᯓ 𝐎𝐰𝐧𝐞𝐫: ${cursiva([].concat(global.config.owner)[0].name)} 👑`
].filter(l => typeof l === 'string').join('\n'),
author: ''
}

// --- ALIAS GLOBALES (para escribir plugins más corto) ---
global.owner = [].concat(global.config.owner).map(o => o.number)
global.botName = global.config.bot.name
global.packname = global.sticker.packname
global.author = global.sticker.author
global.prefixes = global.config.prefixes
global.msg = global.messages
