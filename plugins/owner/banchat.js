let handler = async (m, { command, chat }) => {
  const banear = ['banchat', 'banearchat'].includes(command)
  if (banear === Boolean(chat.banned)) return m.reply(banear ? '_Este grupo ya estaba baneado, el bot no responde comandos aquí._ 🚫' : '_Este grupo no estaba baneado, el bot responde comandos aquí._')
  chat.banned = banear
  return m.reply(banear
    ? '_Este grupo fue baneado, el bot no responderá comandos aquí._ 🚫'
    : '_Este grupo fue desbaneado, el bot volverá a responder comandos aquí._ ✅')
}

handler.command = ['banchat', 'banearchat', 'unbanchat', 'desbanearchat']
handler.owner = true
handler.group = true

export default handler
