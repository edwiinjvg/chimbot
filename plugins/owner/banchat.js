let handler = async (m, { command, chat }) => {
  const banear = command === 'banchat'
  if (banear === Boolean(chat.banned)) return m.reply(banear ? '_Este grupo ya estaba baneado._ 🚫' : '_Este grupo no estaba baneado._')
  chat.banned = banear
  return m.reply(banear
    ? '_Este grupo fue baneado, nadie puede usar el bot aquí._ 🚫'
    : '_Este grupo fue desbaneado, ya pueden volver a usar el bot._ ✅')
}

handler.command = ['banchat', 'unbanchat']
handler.owner = true
handler.group = true

export default handler
