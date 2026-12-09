import { mandarAlOwner, nombreDe, tag, formatTime } from '../../lib/simple.js'
import { caja } from '../../lib/helpers/caja.js'

const enlace = /chat\.whatsapp\.com\/(?:invite\/)?([0-9A-Za-z]{20,24})/i
const espera = 5 * 60_000
const solicitudes = () => (global.db.data.solicitudes ||= {})

async function yaEstoy(conn, id) {
  try {
    await conn.groupMetadata(id)
    return true
  } catch {
    return false
  }
}

const avisar = (conn, s, texto) =>
  conn.sendMessage(s.chat, { text: texto, mentions: [s.jid] }).catch(e => console.error('❌ join:', e.message))

async function entrar(conn, m, s, pre) {
  try {
    await conn.groupAcceptInvite(s.codigo)
  } catch {
    if (s.jid) await avisar(conn, s, `- _*${tag(s.jid)}*, no pude entrar a *${s.nombre}* porque el link ya no sirve._ 🔗\n- _Manda uno nuevo con *${pre}*._ 📩`)
    await m.reply(`_No pude entrar a *${s.nombre}*, el link ya no sirve._ 🔗`)
    return false
  }
  if (s.jid) await avisar(conn, s, `_*¡${tag(s.jid)}*, ya entré a *${s.nombre}*! Gracias por invitarme._ 🤖`)
  return m.reply(`_Entré a *${s.nombre}*._ ✅`)
}

let handler = async (m, { conn, args, usedPrefix, command, user, isOwner }) => {
  const pre = usedPrefix + command
  const lista = solicitudes()
  const accion = (args[0] || '').toLowerCase()
  const codigo = (args.join(' ').match(enlace) || [])[1]

  if (isOwner && ['aceptar', 'si', 'sí', 'rechazar', 'no'].includes(accion)) {
    const n = args[1]
    const s = lista[n]
    if (!s) {
      await m.reply(`_No hay ninguna solicitud con el número *${n || '?'}*._ 🤔`)
      return false
    }
    delete lista[n]
    if (['aceptar', 'si', 'sí'].includes(accion)) return entrar(conn, m, s, pre)
    await avisar(conn, s, `_*${tag(s.jid)}*, mi creador no aceptó meterme a *${s.nombre}* esta vez._ 😿`)
    return m.reply(`_Rechacé la solicitud de *${s.nombre}*._ ❌`)
  }

  if (!codigo) {
    const pendientes = Object.entries(lista)
    if (isOwner && pendientes.length) {
      const lineas = pendientes.map(([n, s]) => `  _*${n}.* ${s.nombre} (*${s.miembros}* miembros)_`)
      return m.reply(`${caja('  📥 *「 SOLICITUDES 」* 📥', lineas)}\n- _Acepta con *${pre} aceptar <número>* o rechaza con *${pre} rechazar <número>*._ 📥`)
    }
    await m.reply(`- _Escribe *${pre} <link del grupo>* para pedir que entre a tu grupo._ 🤖\n- _Mi creador revisa la solicitud y, si la acepta, entro solo._ 📩`)
    return false
  }

  const info = await conn.groupGetInviteInfo(codigo).catch(() => null)
  if (!info?.id) {
    await m.reply('_Ese link no sirve o ya lo cambiaron, manda uno nuevo._ 🔗')
    return false
  }
  const nombre = info.subject || 'un grupo'
  if (await yaEstoy(conn, info.id)) {
    await m.reply(`_Ya estoy en *${nombre}*._ 🤖`)
    return false
  }

  const pedida = Object.keys(lista).find(n => lista[n].grupo === info.id)
  if (isOwner) {
    const s = pedida ? { ...lista[pedida], codigo } : { codigo, nombre }
    if (pedida) delete lista[pedida]
    return entrar(conn, m, s, pre)
  }

  if (pedida) {
    await m.reply(`_Ya hay una solicitud para *${nombre}*, espera a que mi creador la revise._ ⏳`)
    return false
  }
  const falta = espera - (Date.now() - (user.lastJoin || 0))
  if (falta > 0) {
    await m.reply(`_Espera *${formatTime(falta)}* para mandar otra solicitud._ ⏳`)
    return false
  }

  const n = String(Math.max(0, ...Object.keys(lista).map(Number)) + 1)
  lista[n] = { codigo, grupo: info.id, nombre, miembros: info.size ?? info.participants?.length ?? 0, jid: m.sender, chat: m.chat, fecha: Date.now() }
  const quien = m.pn(m.sender)
  const aviso = {
    text: `${caja('  📥 *「 SOLICITUD 」* 📥', [
      `  _De: *${tag(quien)}*_ 👤`,
      `  _Nombre: *${nombreDe(conn, m, m.sender) || 'sin nombre'}*_ 🏷️`,
      `  _Grupo: *${nombre}*_ 👥`,
      `  _Miembros: *${lista[n].miembros}*_ 🙋`
    ])}\n- _Acéptala con *${pre} aceptar ${n}* o recházala con *${pre} rechazar ${n}*._ 📥`,
    mentions: [quien]
  }
  if (!await mandarAlOwner(conn, aviso)) {
    delete lista[n]
    await m.reply('_No pude mandarle tu solicitud a mi creador, inténtalo más tarde._ 😿')
    return false
  }
  user.lastJoin = Date.now()
  return m.reply(`- _¡Listo! Le mandé tu solicitud a mi creador._ 📩\n- _Cuando la acepte, entro a *${nombre}*._ 🤖`)
}

handler.command = ['join', 'invitar']
handler.allowPrivate = true
handler.exp = 0

export default handler
