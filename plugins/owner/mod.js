import { getTarget, tag } from '../../lib/simple.js'
import { isOwnerJid, isModJid, getModNumbers } from '../../lib/permissions.js'
import { jidNumber, normalizeJid } from '../../lib/helpers/jid.js'

async function lidDe(conn, numero) {
  try {
    return jidNumber(await conn.signalRepository?.lidMapping?.getLIDForPN(`${numero}@s.whatsapp.net`)) || null
  } catch {
    return null
  }
}

function lista(m) {
  const enConfig = getModNumbers()
  const guardados = (global.db.data.mods ||= []).map(x => x.numero).filter(n => !enConfig.includes(n))
  const todos = [...enConfig, ...guardados].map(n => `${n}@s.whatsapp.net`)
  if (!todos.length) return m.reply('_Todavía no hay mods. Dale mod a alguien con *.mod @usuario*._')
  return m.reply(
    ['- _*Mods del bot:*_ 🛡️', ...todos.map((j, i) => `- _${i + 1}. *${tag(j)}*_${enConfig.includes(jidNumber(j)) ? ' (config.js)' : ''}`)].join('\n'),
    { mentions: todos }
  )
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (command === 'mods') return lista(m)

  const objetivo = getTarget(m, text)
  if (!objetivo) return m.reply(`_Menciona, responde o escribe el número del usuario: *${usedPrefix + command} @usuario*._`)
  const jid = m.pn ? m.pn(objetivo) : objetivo
  const numero = jidNumber(jid)
  const mentions = [jid]
  const mods = global.db.data.mods ||= []

  if (command === 'mod') {
    if (isOwnerJid(jid) || isOwnerJid(objetivo)) return m.reply('_Tú ya tienes todos los permisos, eres el owner._')
    if (normalizeJid(jid) === normalizeJid(conn.user?.id)) return m.reply('_No puedo hacerme moderador a mí mismo._')
    if (isModJid(jid) || isModJid(objetivo)) return m.reply(`_*${tag(jid)}* ya era moderador del bot._`, { mentions })
    const lid = objetivo.endsWith('@lid') ? jidNumber(objetivo) : await lidDe(conn, numero)
    mods.push({ numero, lid })
    return m.reply(`_*${tag(jid)}* ahora es moderador del bot._`, { mentions })
  }

  const indice = mods.findIndex(x => x.numero === numero || x.lid === numero || x.lid === jidNumber(objetivo))
  if (indice < 0) {
    if (isModJid(jid) || isModJid(objetivo)) return m.reply(`_*${tag(jid)}* es moderador desde config.js, para quitarlo hay que borrarlo de ahí._`, { mentions })
    return m.reply(`_*${tag(jid)}* no era moderador del bot._`, { mentions })
  }
  mods.splice(indice, 1)
  return m.reply(`_*${tag(jid)}* ya no es moderador del bot._`, { mentions })
}

handler.command = ['mod', 'unmod', 'mods']
handler.owner = true
handler.allowPrivate = true

export default handler
