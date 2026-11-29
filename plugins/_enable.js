import { chatFeatures, botFeatures, featureAliases } from '../lib/features.js'
import { caja, separador } from '../lib/helpers/caja.js'

// Orden en el que salen en el menú (las que no estén aquí salen al final)
const orden = [
  'antilink', 'antiviewonce', 'antidelete', 'autolevelup', 'autosticker', 'modoadmin',
  'detect', 'reaction', 'gifs', 'welcome', 'nsfw',
  'antiprivate', 'anticall', 'antispam', 'autoread', 'self'
]
// Nombre que se muestra en el menú (si es distinto del interno)
const nombreVisible = { modoadmin: 'onlyadmin' }
const mostrar = f => nombreVisible[f] ?? f

let handler = async (m, { args, command, chat, settings, usedPrefix }) => {
  const enable = ['on', 'enable'].includes(command)
  const type = (args[0] || '').toLowerCase()

  // ======================
  // .on / .off sin opción: estado de todas las funciones
  // ======================
  if (!type) {
    const todas = [...new Set([...orden,...chatFeatures, ...botFeatures])]
      .filter(f => botFeatures.includes(f) || (m.isGroup && chatFeatures.includes(f))) // las del grupo solo en grupos

    const lineas = todas.map(f => {
      const activo = botFeatures.includes(f) ? settings[f] : chat[f]
      return ` _${mostrar(f)}_ → ${activo ? '✅' : '❌'}`
    })

    const menu = caja(' ✅ *「 ON / OFF 」* ❌', [
      ' _*Activado:*_ ✅',
      ' _*Desactivado:*_ ❌',
      separador,
      ...lineas
    ])
    return m.reply(`${menu}\n- _Usa *${usedPrefix}on <opción>* o *${usedPrefix}off <opción>* para cambiar el estado._\n- _Algunos solo los puede modificar mi creador._`)
  }

  const feature = featureAliases[type] || type
  const isBot = botFeatures.includes(feature)
  const isChat = chatFeatures.includes(feature)

  if (!isBot && !isChat) {
    const disponibles = caja(' _*Variables disponibles:*_', [...chatFeatures, ...botFeatures].map(f => ` _${mostrar(f)}_`))
    return m.reply(`- _La variable *"${type}"* no existe o no se puede modificar._\n${disponibles}`)
  }

  // Las del bot son globales y solo las toca el owner; las del grupo, los admins
  if (isBot && !m.isOwner) return m.reply(global.messages.owner)

  if (isChat) {
    if (!m.isGroup) return m.reply('_¡Este comando solo puede ser utilizado en grupos!_')
    if (!(m.isAdmin || m.isOwner)) return m.reply('_¡Solo administradores pueden utilizar este comando!_')
  }

  const store = isBot ? settings : chat
  if (store[feature] === enable) {
    return m.reply(`_La opción *"${mostrar(feature)}"* ya está ${enable ? 'activada' : 'desactivada'}_.`)
  }

  store[feature] = enable

  let reply = `_Se ${enable ? 'activó' : 'desactivó'} la opción *"${mostrar(feature)}"* ${isBot ? 'para el bot' : 'para este grupo'}._`
  if (enable && feature === 'antilink' && !m.isBotAdmin) reply += '\n\n⚠️ Ojo: necesito ser admin pa que esto funcione'
  if (feature === 'gifs') reply += enable
  ? '\n_Las apuestas volverán a mandarse con animación._'
  : '\n_Las apuestas se mandarán solo con texto._'
  return m.reply(reply)
}

handler.help = ['on <opción>', 'off <opción>']
handler.tags = ['grupo']
handler.command = /^(on|off|enable|disable)$/i

export default handler