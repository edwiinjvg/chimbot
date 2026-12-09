const handler = async m => {
  const enviado = Number(m.messageTimestamp) * 1000
  const ms = Math.max(0, Date.now() - (enviado || Date.now()))
  return m.reply(`_¡Pong! Respondí en *${ms}* ms._ 🏓`)
}

handler.command = ['ping', 'p']
handler.allowPrivate = true
handler.exp = 0

export default handler
