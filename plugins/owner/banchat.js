let handler = async (m, { command, chat }) => {
  const banear = command === 'banchat'
  if (banear === Boolean(chat.banned)) return m.reply(banear ? '_Este grupo ya estaba baneado, el bot no responde comandos aquí._ 🚫' : '_Este grupo no estaba baneado, el bot responde comandos aquí._')
  chat.banned = banear
  return m.reply(banear
    ? '_Este grupo fue baneado, el bot no responderá comandos aquí._ 🚫'
    : '_Este grupo fue desbaneado, el bot volverá a responder comandos aquí._ ✅')
}

handler.command = ['banchat', 'unbanchat']
handler.owner = true
handler.group = true

export default handler
