import fs from 'fs'
import path from 'path'
import chalk from 'chalk'
import { fileURLToPath, pathToFileURL } from 'url'

import { initUser, initChat, initSettings } from './lib/database.js'
import { smsg, formatTime } from './lib/simple.js'
import { logMessage } from './lib/logMessage.js'
import { addExp } from './lib/level.js'
import { normalizeJid } from './lib/helpers/jid.js'
import { validatePlugin } from './lib/pluginValidator.js'
import { economia, processEconomy, refund } from './lib/economia.js'

import { storeMessage } from './lib/events/antidelete.js'
import antiviewonceEvent from './lib/events/antiviewonce.js'
import antilinkEvent from './lib/events/antilink.js'
import autoStickerEvent from './lib/events/autosticker.js'

const escapar = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const esOnBot = text => {
  const prefijos = global.config.prefixes.map(escapar).join('|')
  return new RegExp(`^\\s*(${prefijos})\\s*(on|enable)\\s+bot\\s*$`, 'i').test(text || '')
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pluginsDir = path.join(__dirname, 'plugins')

global.plugins = {}

const listPlugins = (dir = pluginsDir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return listPlugins(full)
    return entry.name.endsWith('.js') ? [full] : []
  })

const pluginName = file => path.relative(pluginsDir, file).replace(/\\/g, '/')

async function loadPlugin(file) {
  const name = pluginName(file)
  try {
    const mod = await import(`${pathToFileURL(file).href}?v=${Date.now()}`)
    const plugin = mod.default
    if (typeof plugin !== 'function') throw new Error('debe exportar por defecto una función handler')
    if (!plugin.command) throw new Error('le falta handler.command')
    global.plugins[name] = plugin
  } catch (e) {
    delete global.plugins[name]
    console.error(chalk.red(`❌ Plugin ${name}: ${e.message}`))
  }
}

export async function loadPlugins() {
  for (const file of listPlugins()) await loadPlugin(file)
  console.log(chalk.green(`✔ ${Object.keys(global.plugins).length} plugins cargados`))

  try {
    const timers = new Map()
    fs.watch(pluginsDir, { recursive: true }, (_, filename) => {
      if (!filename || !filename.endsWith('.js')) return
      clearTimeout(timers.get(filename))
      timers.set(filename, setTimeout(async () => {
        const file = path.join(pluginsDir, filename)
        if (fs.existsSync(file)) {
          await loadPlugin(file)
          console.log(chalk.yellow(`♻️  Plugin recargado: ${filename}`))
        } else {
          delete global.plugins[pluginName(file)]
        }
      }, 200))
    })
  } catch {}
}

// handler.command puede ser RegExp, string o array de ambos
function matchCommand(plugin, command) {
  const test = c => {
    if (c instanceof RegExp) {
      c.lastIndex = 0
      return c.test(command)
    }
    return c === command
  }
  const c = plugin.command
  return Array.isArray(c) ? c.some(test) : test(c)
}

// Reacciones (.on reaction): un emoji al azar, máx. 1 cada 5 s por chat
const reacciones = ['😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😋', '😜', '🤪', '🌟', '🤓', '😎', '🤩', '🥳', '😏', '💫', '🥺', '😭', '😤', '🤯', '😳', '😱', '🤗', '🤔', '🫣', '🤭', '🤖', '🍭', '🤫', '😐', '😬', '🙄', '😴', '🥴', '🤑', '🤠', '😈', '👻', '😺', '😹', '😻', '🫶', '👍', '✌️', '🙏', '🫂', '🗿', '✨', '⚡', '🔥', '🌈', '❤️', '💜', '🖤', '💔', '💕', '💋', '👑', '🍟', '🍓', '🌸']
const regexReaccion = /(ción|dad|aje|oso|izar|mente|pero|tion|age|ous|ate|and|but|ify|ai|yuki|a|s)/i
const lastReaction = new Map()

function maybeReact(m, chat) {
  if (!chat.reaction || m.fromMe || !regexReaccion.test(m.text || '')) return
  const now = Date.now()
  if (now - (lastReaction.get(m.chat) ?? 0) < 5000) return
  lastReaction.set(m.chat, now)
  m.react(reacciones[Math.floor(Math.random() * reacciones.length)])
}

// Antispam: más de 5 comandos en 10 s = 15 s ignorado
const spam = new Map()

function checkSpam(m, user) {
  const now = Date.now()
  const entry = spam.get(m.sender) ?? { hits: [], until: 0 }
  spam.set(m.sender, entry)

  if (now < entry.until) return 'silent'

  entry.hits = entry.hits.filter(t => now - t < 10_000)
  entry.hits.push(now)
  if (entry.hits.length <= 5) return null

  entry.until = now + 15_000
  entry.hits = []
  user.spam++
  return 'warn'
}

export async function handler(sock, raw) {
  try {
    if (!raw?.message || raw.key?.remoteJid === 'status@broadcast') return

    const m = await smsg(sock, raw)
    if (!m) return

    const botJid = normalizeJid(sock.user.id)
    const settings = initSettings(botJid)
    const user = initUser(m.sender)
    const chat = initChat(m.chat)

    storeMessage(raw)
    if (settings.autoread && !m.fromMe) {
      await sock.readMessages([m.key]).catch(() => {})
    }

    await logMessage(m)

    if (user.banned && !m.isOwner) return
    if (settings.self && !m.isOwner) return

    // .off bot: en ese grupo el bot no hace nada; solo deja pasar el .on bot de admins y owner
    if (m.isGroup && chat.bot === false && !((m.isOwner || m.isAdmin) && esOnBot(m.text))) return

    if (m.isGroup && chat.muted?.[m.sender] && m.isBotAdmin && !m.isAdmin && !m.isOwner) {
      await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
      return
    }

    if (await antilinkEvent(sock, m)) return
    if (m.isGroup) antiviewonceEvent(sock, m)

    if (m.isGroup && chat.modoadmin && !m.isAdmin && !m.isOwner) return

    // handler.before: revisa todos los mensajes; si devuelve true, el mensaje ya se atendió
    for (const plugin of Object.values(global.plugins)) {
      if (typeof plugin.before !== 'function') continue
      try {
        if (await plugin.before.call(sock, m, { conn: sock, user, chat, settings })) return
      } catch (e) {
        console.error(chalk.red('❌ Error en before:'), e)
      }
    }

    const body = (m.text || '').trim()
    if (!body) return

    const usedPrefix = global.config.prefixes.find(p => body.startsWith(p))
    if (!usedPrefix) {
      maybeReact(m, chat)
      if (chat.autosticker) await autoStickerEvent(sock, m)
      return
    }

    const match = body.slice(usedPrefix.length).trim().match(/^(\S+)\s*([\s\S]*)$/)
    if (!match) return

    const command = match[1].toLowerCase()
    const text = match[2].trim()
    const args = text ? text.split(/\s+/) : []

    const plugin = Object.values(global.plugins).find(p => matchCommand(p, command))
    if (!plugin) return

    if (settings.antispam && !m.isOwner) {
      const status = checkSpam(m, user)
      if (status === 'silent') return
      if (status === 'warn') return m.reply('_No hagas spam, espera unos segundos antes de usar otro comando._')
    }

    const error = validatePlugin({ plugin, m, user, chat, settings, usedPrefix })
    if (error) return m.reply(error)

    // Cooldown antes de cobrar, para no cobrar si todavía toca esperar
    const cd = plugin.cooldown
    const prevStamp = cd ? user[cd.key] || 0 : 0
    if (cd) {
      const diff = cd.time - (Date.now() - prevStamp)
      if (diff > 0) {
        return m.reply(cd.message ? cd.message(diff) : `Espera ${formatTime(diff)} 😴`)
      }
    }

    const ecoError = processEconomy(user, plugin)
    if (ecoError) return m.reply(ecoError)

    if (cd) user[cd.key] = Date.now()

    // Si el plugin falla o devuelve false, se devuelve lo cobrado y el cooldown
    const undo = () => {
      refund(user, plugin)
      if (cd) user[cd.key] = prevStamp
    }

    let result
    try {
      result = await plugin.call(sock, m, {
        conn: sock,
        text,
        args,
        usedPrefix,
        command,
        user,
        chat,
        settings,
        isAdmin: m.isAdmin,
        isBotAdmin: m.isBotAdmin,
        isOwner: m.isOwner,
        groupMetadata: m.groupMetadata,
        participants: m.participants
      })
    } catch (e) {
      undo()
      if (m.reaccionando) m.react(global.reacciones?.error ?? '❌')
      console.error(chalk.red(`❌ Error en ${usedPrefix}${command}:`), e)
      return m.reply(global.messages.error).catch(() => {})
    }

    if (m.reaccionando) {
      await m.react(result === false ? (global.reacciones?.error ?? '❌') : (global.reacciones?.listo ?? '✅'))
    }

    if (result === false) return undo()

    if (settings.autolevelup) {
      const lvl = addExp(user, plugin.exp ?? economia.expComando)
      if (lvl?.levelUp) {
        let up = `🔥 Subiste a nivel ${user.level}`
        if (lvl.role) up += `\n🎉 Nuevo rol: ${lvl.role}`
        await m.reply(up)
      }
    }
  } catch (e) {
    console.error('❌ Error handler:', e)
  }
}