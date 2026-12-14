import fs from 'fs'
import path from 'path'
import chalk from 'chalk'
import { fileURLToPath, pathToFileURL } from 'url'

import { initUser, initChat, initSettings, cuentaVacia, guardarNombre } from './lib/database.js'
import { smsg, formatTime, descargando, mensajeDescargando } from './lib/simple.js'
import { logMessage } from './lib/consola.js'
import { addExp, mensajeNivel } from './lib/level.js'
import { normalizeJid } from './lib/helpers/jid.js'
import { economia, processEconomy, refund, precioDe, precioMonedasDe, mensajeCobro, mensajeCobroMonedas } from './lib/economy.js'

import { storeMessage } from './lib/events/antidelete.js'
import antilinkEvent, { antinsfwEvent } from './lib/events/antilink.js'
import antispamEvent from './lib/events/antispam.js'

const escapar = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const esOnBot = text => {
  const prefijos = global.config.prefixes.map(escapar).join('|')
  return new RegExp(`^\\s*(${prefijos})\\s*(on|enable)\\s+bot\\s*$`, 'i').test(text || '')
}

function validatePlugin({ plugin, m, user, chat, settings }) {
  const msg = global.messages

  if (!m.isGroup && settings.antiprivate && !m.isOwner && !plugin.allowPrivate)
    return msg.antiprivate

  if (plugin.owner && !m.isOwner)
    return msg.owner

  if (plugin.mod && !m.isMod)
    return msg.mod

  if (plugin.group && !m.isGroup)
    return msg.group

  if (plugin.private && m.isGroup)
    return msg.private

  if (plugin.registered && !user.registered)
    return msg.registered

  if (plugin.nsfw && m.isGroup && !chat.nsfw)
    return msg.nsfw

  if (plugin.adult && !(user.registered && user.age >= 18))
    return msg.adult

  if ((plugin.admin || plugin.groupAdmin) && !(m.isAdmin || m.isOwner))
    return msg.admin

  if (plugin.botAdmin && !m.isBotAdmin)
    return msg.botAdmin

  return null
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
  console.log(chalk.green(`${Object.keys(global.plugins).length} plugins cargados ✔️`))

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

export async function handler(sock, raw) {
  try {
    if (!raw?.message || raw.key?.remoteJid === 'status@broadcast') return

    const m = await smsg(sock, raw)
    if (!m) return

    const botJid = normalizeJid(sock.user.id)
    const settings = initSettings(botJid)
    const chat = initChat(m.chat)
    if (m.pushName && !m.fromMe) guardarNombre(m.sender, m.pushName)
    let user = global.db.data.users[m.sender] || cuentaVacia()
    const desconocido = m.mtype === 'desconocido'

    if (!desconocido) {
      storeMessage(raw)
      if (settings.autoread && !m.fromMe) {
        await sock.readMessages([m.key]).catch(() => {})
      }
      await logMessage(m)
    }

    if (global.db.data.users[m.sender]?.banned && !m.isOwner) return
    if (settings.self && !m.isOwner) return

    if (m.isGroup && chat.banned && !m.isOwner) return
    if (m.isGroup && chat.baneados?.includes(m.sender) && !m.isOwner) return
    if (m.isGroup && chat.bot === false && !((m.isMod || m.isAdmin) && esOnBot(m.text))) return

    if (m.isGroup && chat.muted?.[m.sender] && m.isBotAdmin && !m.isAdmin && !m.isOwner) {
      await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
      return
    }
    if (desconocido) return

    if (await antilinkEvent(sock, m)) return
    if (await antinsfwEvent(sock, m)) return
    if (await antispamEvent(sock, m)) return

    if (m.isGroup && chat.modoadmin && !m.isAdmin && !m.isOwner) return

    const conBefore = Object.values(global.plugins).filter(p => typeof p.before === 'function')
    for (const plugin of [...conBefore.filter(p => !p.alFinal), ...conBefore.filter(p => p.alFinal)]) {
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
      return
    }

    const match = body.slice(usedPrefix.length).trim().match(/^(\S+)\s*([\s\S]*)$/)
    if (!match) return

    const command = match[1].toLowerCase()
    const text = match[2].trim()
    const args = text ? text.split(/\s+/) : []

    const plugin = Object.values(global.plugins).find(p => matchCommand(p, command))
    if (!plugin) return
    user = initUser(m.sender)

    const error = validatePlugin({ plugin, m, user, chat, settings, usedPrefix })
    if (error) return m.reply(error)

    if (plugin.descarga && descargando.has(m.sender)) return m.reply(mensajeDescargando)

    const cd = plugin.cooldown
    const prevStamp = cd ? user[cd.key] || 0 : 0
    if (cd) {
      const diff = cd.time - (Date.now() - prevStamp)
      if (diff > 0) {
        return m.reply(cd.message ? cd.message(diff) : `Espera ${formatTime(diff)} 😴`)
      }
    }

    const cobro = { coins: precioMonedasDe(plugin, m, { text, args, command }), diamonds: precioDe(plugin, m, { text, args, command }) }
    if ((cobro.coins || cobro.diamonds) && !user.registered) return m.reply(global.messages.registered)
    const ecoError = processEconomy(user, cobro, usedPrefix)
    if (ecoError) return m.reply(ecoError)

    if (cd) user[cd.key] = Date.now()

    const undo = () => {
      refund(user, cobro)
      if (cd) user[cd.key] = prevStamp
    }

    m.textoCobro = [cobro.coins && mensajeCobroMonedas(cobro.coins), cobro.diamonds && mensajeCobro(cobro.diamonds)].filter(Boolean).join('\n')
    m.conCobro = (caption = '') => {
      if (!m.textoCobro || m.cobroMostrado) return caption
      m.cobroMostrado = true
      return caption ? `${caption}\n\n${m.textoCobro}` : m.textoCobro
    }

    let result
    if (plugin.descarga) descargando.add(m.sender)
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
        isMod: m.isMod,
        groupMetadata: m.groupMetadata,
        participants: m.participants
      })
    } catch (e) {
      undo()
      if (m.reaccionando) m.react(global.reactions?.error ?? '❌')
      console.error(chalk.red(`❌ Error en ${usedPrefix}${command}:`), e)
      return m.reply(global.messages.error).catch(() => {})
    } finally {
      if (plugin.descarga) descargando.delete(m.sender)
    }

    if (m.reaccionando) {
      await m.react(result === false ? (global.reactions?.error ?? '❌') : (global.reactions?.success ?? '✅'))
    }

    if (result === false) return undo()

    if (m.textoCobro && !m.cobroMostrado) await m.reply(m.textoCobro)

    const exp = plugin.exp ?? economia.expComando
    if (chat.autolevelup) {
      const lvl = addExp(user, exp)
      if (lvl?.levelUp) await m.reply(mensajeNivel(user, lvl))
    } else {
      user.exp += exp
    }
  } catch (e) {
    console.error('❌ Error handler:', e)
  }
}