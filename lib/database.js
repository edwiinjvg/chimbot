import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbDir = path.join(__dirname, 'database')
const dbPath = path.join(dbDir, 'database.json')
const SAVE_EVERY_MS = 30_000

let lastSaved = ''
let started = false

// ======================
// BASE
// ======================
const freshDb = () => ({ users: {}, chats: {}, settings: {} })

global.db = { data: freshDb() }

// ======================
// LOAD (una sola vez al iniciar; la base vive en memoria)
// ======================
export function loadDatabase() {
  fs.mkdirSync(dbDir, { recursive: true })

  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, 'utf-8')
      global.db.data = { ...freshDb(), ...JSON.parse(raw) }
    } catch {
      console.error('❌ Database corrupta, creando nueva (copia en database.json.bak)')
      try { fs.copyFileSync(dbPath, dbPath + '.bak') } catch {}
      global.db.data = freshDb()
    }
  }

  if (!started) {
    started = true
    setInterval(saveDatabase, SAVE_EVERY_MS).unref()

    const shutdown = () => {
      saveDatabase()
      process.exit(0)
    }
    process.on('SIGINT', shutdown)
    process.on('SIGTERM', shutdown)
    process.on('exit', saveDatabase)
  }

  saveDatabase()
}

// ======================
// SAVE (atómico y solo si hubo cambios)
// ======================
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

// ======================
// RESET (borra todo: usuarios, grupos, ajustes y el pozo del jackpot)
// ======================
// Antes deja una copia en database-respaldo.json por si fue sin querer
export function resetDatabase() {
  saveDatabase()
  try { fs.copyFileSync(dbPath, path.join(dbDir, 'database-respaldo.json')) } catch {}
  global.db.data = freshDb()
  saveDatabase()
}

// ======================
// HELPERS
// ======================
function applyDefaults(target, defaults) {
  for (const [key, def] of Object.entries(defaults)) {
    const value = target[key]
    const invalid = value === undefined || (def !== null && typeof value !== typeof def)
    // Los objetos se clonan para que cada usuario/chat tenga el suyo
    if (invalid) target[key] = def !== null && typeof def === 'object' ? structuredClone(def) : def
  }
  return target
}

// ======================
// INIT USER
// ======================
// coins    = dinero / monedas
// diamonds = límite de uso / diamantes
export function initUser(jid) {
  const defaults = {
    // registro
    registered: false,
    hasRegisteredBefore: false,
    name: null,
    age: null,
    id: null,
    banned: false,
    marry: null,

    // economía
    coins: 0,
    diamonds: 0,
    bank: 0,

    // nivel
    exp: 0,
    level: 1,
    role: 'Novato',

    // cooldowns (timestamps)
    lastDaily: 0,
    lastMine: 0,
    lastMineXP: 0,
    lastMine3: 0,
    lastWork: 0,
    lastRob: 0
  }

  const users = global.db.data.users
  users[jid] ||= {}
  return applyDefaults(users[jid], defaults)
}

// ======================
// INIT CHAT
// ======================
export function initChat(jid) {
  const defaults = {
    bot: true,
    nsfw: false,
    welcome: false,
    detect: false,
    antidelete: false,
    antilink: false,
    antispam: false,
    autolevelup: true,
    gifs: false,
    modoadmin: false,
    reaction: true,
    welcomeMessage: null,
    byeMessage: null,
    muted: {},
    warns: {}
  }

  const chats = global.db.data.chats
  chats[jid] ||= {}
  return applyDefaults(chats[jid], defaults)
}

// ======================
// INIT SETTINGS (globales del bot)
// ======================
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
