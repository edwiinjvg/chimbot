let handler = async (m, { text, usedPrefix, command, chat }) => {
  if (!text) {
    return m.reply(`- _Guarda el mensaje de *${['setwelcome', 'setbienvenida'].includes(command) ? 'bienvenida' : 'despedida'}* con *${usedPrefix + command} <mensaje>*._ 👋\n- _Puedes usar *@user* para mencionar al usuario y *@group* para el nombre del grupo._`)
  }

  if (['setwelcome', 'setbienvenida'].includes(command)) {
    chat.welcomeMessage = text
    return m.reply('_El mensaje de bienvenida se ha guardado correctamente._')
  }

  chat.byeMessage = text
  return m.reply('_El mensaje de despedida se ha guardado correctamente._')
}

handler.command = ['setwelcome', 'setbienvenida', 'setbye', 'setdespedida']
handler.registered = false
handler.group = true
handler.admin = true

export default handler
