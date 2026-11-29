import './config.js'
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers
} from '@whiskeysockets/baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import chalk from 'chalk'
import readline from 'readline'
import fs from 'fs'

import { loadDatabase, initSettings } from './lib/database.js'
import { cachedGroupMetadata, updateGroupParticipants, updateGroupInfo, cargarLidsOwner } from './lib/permissions.js'
import { normalizeJid } from './lib/helpers/jid.js'
import { loadPlugins, handler } from './handler.js'

// EVENTOS
import welcomeEvent from './lib/events/welcome.js'
import { detectParticipants, detectGroup, detectStub } from './lib/events/detect.js'
import { antideleteEvent } from './lib/events/antidelete.js'

const AUTH_DIR = './auth'
const logger = pino({ level: 'silent' })

// Modo de vinculación: --pairing | --qr | (pregunta al iniciar)
const argMode = process.argv.includes('--pairing')
  ? 'pairing'
  : process.argv.includes('--qr') ? 'qr' : null
let mode = argMode
let phone = null

const ask = question => new Promise(resolve => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  rl.question(question, answer => {
    rl.close()
    resolve(answer.trim())
  })
})

process.on('unhandledRejection', e => console.error(chalk.red('❌ unhandledRejection:'), e))
process.on('uncaughtException', e => console.error(chalk.red('❌ uncaughtException:'), e))

// La base de datos y los plugins se cargan UNA sola vez
loadDatabase()
await loadPlugins()

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR)
  const { version } = await fetchLatestBaileysVersion()

  // ======================
  // VINCULACIÓN (solo si todavía no hay sesión)
  // ======================
  // (creds.me existe si ya hay sesión; registered queda en false cuando se vinculó con QR)
  if (!state.creds.registered && !state.creds.me) {
    if (!mode) {
      const opt = await ask(
        '¿Cómo quieres vincular?\n  1) Código de vinculación (por defecto)\n  2) Código QR\n> '
      )
      mode = opt === '2' ? 'qr' : 'pairing'
    }

    if (mode === 'pairing' && !phone) {
      const def = global.config.bot.number
      const input = await ask(
        `Escribe tu número con indicativo (ej: 573001234567)${def ? ` [Enter = ${def}]` : ''}: `
      )
      phone = (input || def || '').replace(/\D/g, '')
    }
  }

  // Que Baileys use nuestra caché en vez de pedir la info del grupo en cada mensaje (evita rate-overlimit)
  let sock
  sock = makeWASocket({
    version,
    cachedGroupMetadata: cachedGroupMetadata(() => sock),
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
    syncFullHistory: false
  })

  let pairingRequested = false

  sock.ev.on('creds.update', saveCreds)

  // ======================
  // CONEXIÓN
  // ======================
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      if (mode === 'pairing') {
        if (!pairingRequested) {
          pairingRequested = true
          try {
            let code = await sock.requestPairingCode(phone)
            code = code?.match(/.{1,4}/g)?.join('-') ?? code
            console.log('\nCódigo de vinculación:\n', chalk.bgGreen.black(` ${code} `))
            console.log('WhatsApp > Dispositivos vinculados > Vincular con el número de teléfono\n')
          } catch (e) {
            console.error(chalk.red('❌ No se pudo generar el código:'), e.message)
          }
        }
      } else {
        console.log(chalk.yellow('Escanea este QR en WhatsApp > Dispositivos vinculados:'))
        qrcode.generate(qr, { small: true })
      }
    }

    if (connection === 'open') {
      initSettings(normalizeJid(sock.user.id))
      console.log(chalk.green('Bot conectado correctamente ✅'))

      // LID del owner (WhatsApp a veces manda los mensajes con el LID en vez del número)
      const lids = await cargarLidsOwner(sock)
      console.log(lids.length
        ? chalk.green(`👑 Owner reconocido también por su LID: ${lids.join(', ')}`)
        : chalk.yellow('⚠️ No se pudo averiguar el LID del owner; si no te reconoce, pon "lid" en config.js'))
    }

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode

      if (code === DisconnectReason.loggedOut) {
        console.log(chalk.red('🔒 Sesión cerrada desde el celular. Se borra ./auth y hay que vincular otra vez.'))
        fs.rmSync(AUTH_DIR, { recursive: true, force: true })
        mode = argMode
        phone = null
      } else {
        console.log(chalk.yellow(`⚠️ Conexión cerrada (${code ?? 'desconocido'}), reconectando...`))
      }

      setTimeout(() => startBot().catch(e => console.error(e)), 3000)
    }
  })

  // ======================
  // MENSAJES
  // ======================
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return

    for (const raw of messages) {
      if (raw.messageStubType) detectStub(sock, raw)
      handler(sock, raw).catch(e => console.error(chalk.red('❌ handler:'), e))
    }
  })

  // ======================
  // ANTIDELETE
  // ======================
  sock.ev.on('messages.update', updates => antideleteEvent(sock, updates))

  // ======================
  // WELCOME / ADMINS / EXPULSIONES
  // ======================
  sock.ev.on('group-participants.update', async update => {
    updateGroupParticipants(update)
    await welcomeEvent(sock, update)
    await detectParticipants(sock, update)
  })

  // ======================
  // DETECT (nombre, descripción, abierto/cerrado)
  // ======================
  sock.ev.on('groups.update', async updates => {
    for (const update of updates) {
      if (update.id) updateGroupInfo(update)
      await detectGroup(sock, update)
    }
  })

  // ======================
  // ANTICALL
  // ======================
  sock.ev.on('call', async calls => {
    const settings = global.db.data.settings[normalizeJid(sock.user?.id)]
    if (!settings?.anticall) return

    for (const call of calls) {
      if (call.status !== 'offer') continue
      await sock.rejectCall(call.id, call.from).catch(() => {})
      await sock.sendMessage(call.from, { text: 'Nada de llamadas, escribe y ya 😒' }).catch(() => {})
    }
  })
}

startBot().catch(e => {
  console.error(e)
  process.exit(1)
})