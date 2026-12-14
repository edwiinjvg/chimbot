// --- BOT ---
global.config = {
bot: {
name: '𝓒𝓱𝓲𝓶𝓑𝓸𝓽  🌵',
version: '3.0.0',
number: '', // Pon el número del bot aquí, completo y sin el +
},

// --- OWNER ---
owner: {
name: '𝓔𝓭𝔀𝓲𝓷 👑',
number: '', // Pon tu número aquí, completo y sin el +
lid: '...' // Opcional, lo da .lid.
},
// --- MODS ---
mods: [],

// --- PREFIJOS ---
prefixes: ['.', '!', '#', '/', '?', '*']
}

// --- MENSAJES ---
global.messages = {

error: '_Ocurrió un error, inténtalo de nuevo._',
owner: '_¡Solo mi creador puede utilizar este comando!_',
mod: '_¡Este comando solo lo pueden usar mi creador y los mods!_',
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
global.reactions = {
wait: '⏳',
success: '✅',
error: '❌'
}

// --- IA --- 
global.ia = {
key: '', // Pon tu key aquí
modelos: ['gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-4-hydrogen'],

groq: {
key: '', // Pon tu key aquí
modelos: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']
},

// --- IMÁGENES IA ---
cloudflare: {
cuenta: '',
token: ''
}
}

// --- LOLHUMAN ---
global.lolhuman = {
key: '675acbcbe541ff934b3fe166', // Pon tu key aquí
}

// --- STICKERS ---
global.sticker = {
packname: ({ grupo, usuario, cursiva }) => [
grupo && `ᯓ 𝐆𝐫𝐮𝐩𝐨: ${grupo}`,
usuario && `ᯓ 𝐏𝐞𝐝𝐢𝐝𝐨 𝐩𝐨𝐫: ${usuario}`,
(grupo || usuario) && '',
`ᯓ 𝐁𝐨𝐭: ${global.config.bot.name}`,
`ᯓ 𝐎𝐰𝐧𝐞𝐫: ${[].concat(global.config.owner)[0].name}`
].filter(l => typeof l === 'string').join('\n'),
author: ''
}

// --- ALIAS GLOBALES ---
global.owner = [].concat(global.config.owner).map(o => o.number)
global.botName = global.config.bot.name
global.packname = global.sticker.packname
global.author = global.sticker.author
global.prefixes = global.config.prefixes
global.msg = global.messages
