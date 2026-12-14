import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbDir = path.join(__dirname, 'database')
const dbPath = path.join(dbDir, 'database.json')
const respaldosDir = path.join(dbDir, 'respaldos')
const SAVE_EVERY_MS = 30_000
const respaldosGuardados = { diario: 7, manual: 3, resetdb: 3 }

let lastSaved = ''
let started = false
let ultimoDiario = ''

const freshDb = () => ({ users: {}, chats: {}, settings: {}, nombres: {}, mods: [] })

global.db = { data: freshDb() }

const dosCifras = n => String(n).padStart(2, '0')
const fecha = (d = new Date()) => `${d.getFullYear()}-${dosCifras(d.getMonth() + 1)}-${dosCifras(d.getDate())}`
const hora = (d = new Date()) => [d.getHours(), d.getMinutes(), d.getSeconds()].map(dosCifras).join('-')

export function respaldar(tipo, nombre = `${tipo}-${fecha()}-${hora()}`) {
try {
fs.mkdirSync(respaldosDir, { recursive: true })
const destino = path.join(respaldosDir, `${nombre}.json`)
fs.writeFileSync(destino, JSON.stringify(global.db.data, null, 2))
const viejos = fs.readdirSync(respaldosDir).filter(f => f.startsWith(`${tipo}-`)).sort().slice(0, -respaldosGuardados[tipo])
for (const f of viejos) fs.rmSync(path.join(respaldosDir, f), { force: true })
return destino
} catch (err) {
console.error('❌ Error guardando el respaldo:', err.message)
return null
}
}

function respaldoDiario() {
const nombre = `diario-${fecha()}`
if (nombre === ultimoDiario) return
if (fs.existsSync(path.join(respaldosDir, `${nombre}.json`)) || respaldar('diario', nombre)) ultimoDiario = nombre
}

function ultimoRespaldo() {
if (!fs.existsSync(respaldosDir)) return null
const archivos = fs.readdirSync(respaldosDir)
.filter(f => f.endsWith('.json') && !f.startsWith('resetdb-'))
.map(f => ({ f, cuando: fs.statSync(path.join(respaldosDir, f)).mtimeMs }))
.sort((a, b) => b.cuando - a.cuando)
for (const { f } of archivos) {
try {
return { archivo: f, datos: JSON.parse(fs.readFileSync(path.join(respaldosDir, f), 'utf-8')) }
} catch {}
}
return null
}

export function loadDatabase() {
fs.mkdirSync(dbDir, { recursive: true })

if (fs.existsSync(dbPath)) {
try {
const raw = fs.readFileSync(dbPath, 'utf-8')
global.db.data = { ...freshDb(), ...JSON.parse(raw) }
} catch {
try { fs.copyFileSync(dbPath, dbPath + '.bak') } catch {}
const respaldo = ultimoRespaldo()
global.db.data = { ...freshDb(), ...respaldo?.datos }
console.error(respaldo
? `❌ Database corrupta, cargué el respaldo ${respaldo.archivo} (la dañada quedó en database.json.bak)`
: '❌ Database corrupta, creando nueva (copia en database.json.bak)')
}
}

if (!started) {
started = true
setInterval(() => {
saveDatabase()
respaldoDiario()
}, SAVE_EVERY_MS).unref()

const shutdown = () => {
saveDatabase()
process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
process.on('exit', saveDatabase)
}

saveDatabase()
respaldoDiario()
}

export function saveDatabase() {
if (!global.db?.data) return

try {
const json = JSON.stringify(global.db.data, null, 2)
if (json === lastSaved) return

fs.mkdirSync(dbDir, { recursive: true })
fs.writeFileSync(dbPath + '.tmp', json)
fs.renameSync(dbPath + '.tmp', dbPath)
lastSaved = json
} catch (err) {
console.error('❌ Error guardando la database:', err.message)
}
}

export function resetDatabase() {
global.db.data = freshDb()
saveDatabase()
ultimoDiario = `diario-${fecha()}`
respaldar('diario', ultimoDiario)
}

function applyDefaults(target, defaults) {
for (const [key, def] of Object.entries(defaults)) {
const value = target[key]
const invalid = value === undefined || (def !== null && typeof value !== typeof def)
if (invalid) target[key] = def !== null && typeof def === 'object' ? structuredClone(def) : def
}
return target
}

export const cuentaVacia = () => ({
registered: false,
hasRegisteredBefore: false,
name: null,
age: null,
id: null,
banned: false,
marry: null,

coins: 0,
diamonds: 0,
bank: 0,

exp: 0,
level: 1,
role: 'Novato',

lastHourly: 0,
lastDaily: 0,
lastWeekly: 0,
lastMine: 0,
lastMineXP: 0,
lastMinediamonds: 0,
lastWork: 0,
lastRob: 0,
lastBug: 0,
lastSugerencia: 0
})

export function initUser(jid) {
const users = global.db.data.users
users[jid] ||= {}
return applyDefaults(users[jid], cuentaVacia())
}

export const cuentaDe = jid => global.db.data.users[jid]

export function parejasDe(m) {
const chat = initChat(m.chat)
if (chat.parejas && typeof chat.parejas === 'object') return chat.parejas
chat.parejas = {}
if (!m.isGroup) return chat.parejas
const miembros = new Set((m.participants || []).flatMap(p => [p.id, p.jid, p.phoneNumber]).filter(Boolean).map(j => m.pn(j)))
const users = global.db.data.users
for (const [jid, u] of Object.entries(users)) {
if (u.marry && miembros.has(jid) && miembros.has(u.marry) && users[u.marry]?.marry === jid) chat.parejas[jid] = u.marry
}
return chat.parejas
}

export function guardarNombre(jid, nombre) {
global.db.data.nombres ||= {}
global.db.data.nombres[jid] = nombre
}

export function initChat(jid) {
const defaults = {
bot: true,
banned: false,
nsfw: false,
welcome: true,
detect: true,
antidelete: false,
antilink: false,
antinsfw: false,
antispam: false,
autolevelup: true,
gifs: false,
simi: false,
modoadmin: false,
reaction: false,
welcomeMessage: null,
byeMessage: null,
muted: {},
warns: {}
}

const chats = global.db.data.chats
chats[jid] ||= {}
delete chats[jid].reg
delete chats[jid].cuentas
if ('antiporno' in chats[jid]) {
chats[jid].antinsfw ??= chats[jid].antiporno
delete chats[jid].antiporno
}
return applyDefaults(chats[jid], defaults)
}

export function initSettings(botJid) {
const defaults = {
self: false,
autoread: false,
antiprivate: false,
anticall: true
}

const settings = global.db.data.settings
settings[botJid] ||= {}
return applyDefaults(settings[botJid], defaults)
}
