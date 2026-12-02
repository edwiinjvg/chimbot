import './lib/cabeceras.js'
import './lib/consola.js'
import './config.js'
import makeWASocket, {
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  Browsers
} from '@whiskeysockets/baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import chalk from 'chalk'
import cfonts from 'cfonts'
import readline from 'readline'
import fs from 'fs'

import { loadDatabase, initSettings } from './lib/database.js'
import { cachedGroupMetadata, updateGroupParticipants, updateGroupInfo, cargarLidsOwner } from './lib/permissions.js'
import { normalizeJid } from './lib/helpers/jid.js'
import { loadPlugins, handler } from './handler.js'
import { versionWhatsApp, alConectar, alCerrar, siguienteEspera } from './lib/conexion.js'
import { getMessage, contadorReintentos, guardarLoQueEnvia } from './lib/reenvio.js'

import welcomeEvent from './lib/events/welcome.js'
import { detectParticipants, detectGroup, detectStub } from './lib/events/detect.js'
import { antideleteEvent } from './lib/events/antidelete.js'

const coloresBanner = ['#FCD116', '#2F6FDE', '#CE1126']
const anchoConsola = process.stdout.columns || 80
const { string: banner } = cfonts.render('ChimBot', {
  font: anchoConsola >= 66 ? 'block' : 'chrome',
  align: 'center',
  gradient: coloresBanner,
  transitionGradient: true,
  space: false
})
console.log('\n' + banner.replace(/^\n+|\n+$/g, '') + '\n')
const lema = `Bot de WhatsApp · v${global.config.bot.version} · By Edwin`
console.log(' '.repeat(Math.max(0, Math.floor((anchoConsola - lema.length) / 2))) + [
  chalk.hex(coloresBanner[0])('Bot de WhatsApp'),
  chalk.hex(coloresBanner[1])(`v${global.config.bot.version}`),
  chalk.hex(coloresBanner[2])('By Edwin')
].join(chalk.gray(' · ')) + '\n')

const authDir = './auth'
const logger = pino({ level: 'silent' })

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

loadDatabase()
await loadPlugins()

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(authDir)
  const version = await versionWhatsApp()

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

  let sock
  sock = makeWASocket({
    version,
    cachedGroupMetadata: cachedGroupMetadata(() => sock),
    getMessage,
    msgRetryCounterCache: contadorReintentos,
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
    syncFullHistory: false
  })
  guardarLoQueEnvia(sock)

  let pairingRequested = false

  sock.ev.on('creds.update', saveCreds)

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
      alConectar()
      initSettings(normalizeJid(sock.user.id))
      console.log(chalk.green('Bot conectado correctamente ✅'))

      const lids = await cargarLidsOwner(sock)
      if (!lids.length) console.log(chalk.yellow('No se pudo averiguar el LID del owner; si no te reconoce, pon "lid" en config.js'))
    }

    if (connection === 'close') {
      const vinculado = Boolean(state.creds.registered || state.creds.me)
      const cierre = alCerrar(lastDisconnect?.error?.output?.statusCode, vinculado)
      if (cierre.mensaje) console.log(cierre.mensaje)

      if (cierre.borrarSesion) {
        fs.rmSync(authDir, { recursive: true, force: true })
        mode = argMode
        phone = null
      }

      if (cierre.espera !== null) reconectar(cierre.espera)
    }
  })

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return

    for (const raw of messages) {
      const hora = Number(raw.messageTimestamp?.toNumber?.() ?? raw.messageTimestamp) * 1000
      if (hora && Date.now() - hora > 60_000) continue
      if (raw.messageStubType) detectStub(sock, raw)
      handler(sock, raw).catch(e => console.error(chalk.red('❌ handler:'), e))
    }
  })

  sock.ev.on('messages.update', updates => antideleteEvent(sock, updates))

  sock.ev.on('group-participants.update', async update => {
    updateGroupParticipants(update)
    await welcomeEvent(sock, update)
    await detectParticipants(sock, update)
  })

  sock.ev.on('groups.update', async updates => {
    for (const update of updates) {
      if (update.id) updateGroupInfo(update)
      await detectGroup(sock, update)
    }
  })

  const llamadasRespondidas = new Set()

  sock.ev.on('call', async calls => {
    const settings = global.db.data.settings[normalizeJid(sock.user?.id)]
    if (!settings?.anticall) return

    for (const call of calls) {
      if (call.status !== 'offer') continue
      if (call.offline || call.isGroup || call.groupJid) continue
      if (Date.now() - new Date(call.date).getTime() > 60_000) continue
      if (llamadasRespondidas.has(call.id)) continue
      llamadasRespondidas.add(call.id)
      if (llamadasRespondidas.size > 200) llamadasRespondidas.delete(llamadasRespondidas.values().next().value)

      await sock.rejectCall(call.id, call.from).catch(() => {})
      await sock.sendMessage(call.callerPn || call.from, { text: '_No respondo llamadas._' }).catch(() => {})
    }
  })
}

function reconectar(espera) {
  setTimeout(() => {
    startBot().catch(e => {
      console.error(chalk.red('❌ No se pudo reconectar:'), e)
      reconectar(siguienteEspera())
    })
  }, espera)
}

startBot().catch(e => {
  console.error(e)
  process.exit(1)
})