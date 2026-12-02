import chalk from 'chalk'
import { DisconnectReason, fetchLatestBaileysVersion, fetchLatestWaWebVersion } from '@whiskeysockets/baileys'

const esperas = [5_000, 15_000, 60_000, 5 * 60_000, 15 * 60_000]
const tiempoEstable = 60_000

let fallos = 0
let conectadoDesde = 0

const textoEspera = ms => ms >= 60_000 ? `${ms / 60_000} min` : `${ms / 1000} s`

export const siguienteEspera = () => esperas[Math.min(fallos++, esperas.length - 1)]

export async function versionWhatsApp() {
  const web = await fetchLatestWaWebVersion({ signal: AbortSignal.timeout(10_000) })
  if (web.isLatest) return web.version
  const lista = await Promise.race([
    fetchLatestBaileysVersion().catch(() => null),
    new Promise(r => setTimeout(r, 10_000))
  ])
  return lista?.isLatest ? lista.version : web.version
}

export function alConectar() {
  conectadoDesde = Date.now()
}

export function alCerrar(code, vinculado = true) {
  if (conectadoDesde && Date.now() - conectadoDesde >= tiempoEstable) fallos = 0
  conectadoDesde = 0

  if (code === DisconnectReason.connectionReplaced) {
    return { espera: null, mensaje: chalk.red('Hay otra copia del bot abierta con esta misma sesión (440). Esta deja de reconectar para no pelearse con la otra. ⚠️') }
  }

  if (code === DisconnectReason.loggedOut) {
    fallos = 0
    return { espera: 3000, borrarSesion: true, mensaje: chalk.red('Sesión cerrada desde el celular. Se borra ./auth y hay que vincular otra vez. 🔒') }
  }

  if (code === DisconnectReason.restartRequired && !fallos) {
    fallos++
    return { espera: 0 }
  }

  const espera = vinculado ? siguienteEspera() : 3000
  const cuando = textoEspera(espera)
  const avisos = {
    402: chalk.red(`WhatsApp suspendió el número por un tiempo (402). Reintento en ${cuando}... ⏳`),
    403: chalk.red(`WhatsApp bloqueó esta sesión (403), revisa el número en el celular. Reintento en ${cuando}... ⚠️`),
    405: chalk.yellow(`WhatsApp rechazó la versión del bot por vieja (405). Busco la nueva y reintento en ${cuando}... 🔄`)
  }
  return { espera, mensaje: avisos[code] || chalk.yellow(`Conexión cerrada (${code ?? 'desconocido'}), reconectando en ${cuando}... 🔄`) }
}
