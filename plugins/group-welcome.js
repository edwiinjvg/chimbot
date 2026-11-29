// Textos personalizados de bienvenida y despedida (se guardan en chat.welcomeMessage / byeMessage)
// (grupo y admin los revisa el handler con handler.group / handler.admin, con los mensajes de config.js)
let handler = async (m, { text, command, chat }) => {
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
handler.group = true
handler.admin = true

export default handler
