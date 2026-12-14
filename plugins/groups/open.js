let handler = async (m, { conn, usedPrefix, command }) => {
  const cerrar = ['close', 'cerrar'].includes(command)
  try {
    await conn.groupSettingUpdate(m.chat, cerrar ? 'announcement' : 'not_announcement')
    return m.react(global.reactions?.success ?? '✅')
  } catch (e) {
    console.error(`❌ Error en ${usedPrefix}${command}:`, e)
    return m.reply(global.messages.botAdmin)
  }
}

handler.command = ['open', 'abrir', 'close', 'cerrar']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
