import crypto from 'crypto'
import { profileImage } from '../lib/helpers/ui.js'
import { ECONOMIA } from '../lib/economia.js'
import { caja } from '../lib/helpers/caja.js'

const BONO = ECONOMIA.registro

const generateID = users => {
  let id
  do { id = crypto.randomBytes(6).toString('hex') }
  while (Object.values(users).some(u => u.id === id))
  return id
}

let handler = async (m, { conn, args, user, command, usedPrefix }) => {
  const reply = txt => m.reply(txt)

  switch (command) {

    // ======================
    // REGISTRO
    // ======================
    case 'reg':
    case 'register':
    case 'registrar': {

      if (user.registered)
        return reply('_Ya estás registrado, gei_')

      const text = args.join(' ').trim()
      if (!text)
        return reply(`_Usa *${usedPrefix}${command} <nombre> <edad>* para registrarte._`)

      const parts = text.split(/\s+/)
      const age = Number(parts.pop())
      const nameRaw = parts.join(' ')

      if (!nameRaw)
        return reply('_El nombre no puede ir vacío._')

      if (nameRaw.length > 10)
        return reply('_Ese nombre está muy largo._')

      if (!Number.isInteger(age) || age < 12 || age > 30)
        return reply('_Ponte una edad seria, imbécil._')

      const firstTime = !user.hasRegisteredBefore

      user.registered = true
      user.name = nameRaw
      user.age = age
      user.id = generateID(global.db.data.users)

      if (firstTime) {
        user.coins += BONO.monedas
        user.diamonds += BONO.diamantes
        user.hasRegisteredBefore = true
      }

      const datos = caja(' ✅ *「 REGISTRO  」* ✅ ', [
        ` _Nombre: *${nameRaw}*_ 👤`,
        ` _Edad: *${age}*_ ⏳`,
        ` _ID: *${user.id}*_ 🆔`
      ])
      const pie = firstTime
        ? `- _Recompensa: *+${BONO.monedas}* monedas_ 🪙\n- _Recompensa: *+${BONO.diamantes}* diamantes_ 💎`
        : '- _Ya reclamaste tu recompensa antes._'
      const caption = `${datos}\n${pie}`

      const image = await profileImage(conn, m.sender)

      return conn.sendMessage(
        m.chat,
        image ? { image, caption } : { text: caption },
        { quoted: m }
      )
    }

    // ======================
    // VER ID
    // ======================
    case 'id':
    case 'myid': {

      if (!user.registered || !user.id)
        return reply('_No estás registrado todavía, animal._')

      return reply(user.id)
    }

    // ======================
    // ANULAR REGISTRO
    // ======================
    case 'unreg':
    case 'unregister':
    case 'anular': {

      if (!user.registered)
        return reply('_Tú ni estás registrado, qué vas a anular? XD_')

      const inputID = args[0]
      if (!inputID)
        return reply(`_Usa *${usedPrefix}${command} <ID>* para anular tu registro._`)

      if (inputID !== user.id)
        return reply('_Ese no es tu ID, bobo hijueputa_')

      user.registered = false
      user.name = null
      user.age = null
      user.id = null

      return reply('_Registro anulado, te fuiste del sistema._ 👏')
    }
  }
}

handler.help = ['reg <nombre> <edad>', 'unreg <id>', 'id']
handler.tags = ['perfil']
handler.command = /^(reg|register|registrar|unreg|unregister|anular|id|myid)$/i
handler.group = true

export default handler