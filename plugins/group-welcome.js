// Textos personalizados de bienvenida y despedida (se guardan en chat.welcomeMessage / byeMessage)
let handler = async (m, { text, command, chat, isAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply('_¡Este comando solo puede ser utilizado en grupos!_')

  if (!(isAdmin || isOwner)) {
    return m.reply('_Solo los administradores pueden personalizar los mensajes de bienvenida y despedida._')
  }

  if (!text) {
    return m.reply('_Escribe el mensaje que quieres guardar._\n_Puedes usar @user para mencionar al usuario y @group para mencionar el nombre del grupo._')
  }

  if (command === 'setwelcome') {
    chat.welcomeMessage = text
    return m.reply('_El mensaje de bienvenida se ha guardado correctamente._')
  }

  chat.byeMessage = text
  return m.reply('_El mensaje de despedida se ha guardado correctamente._')
}

handler.help = ['setwelcome <texto>', 'setbye <texto>']
handler.tags = ['grupo']
handler.command = ['setwelcome', 'setbye']
handler.registered = true

export default handler
