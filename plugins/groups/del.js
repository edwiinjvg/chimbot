let handler = async (m, { conn, usedPrefix, command }) => {
  if (!m.quoted) return m.reply(`_Responde a un *mensaje* con *${usedPrefix + command}* para borrarlo._ 🗑️`)
  return conn.sendMessage(m.chat, { delete: m.quoted.key })
}

handler.command = ['del', 'delete', 'borrar']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
