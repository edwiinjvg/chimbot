let handler = async (m, { conn }) => {
  try {
    await conn.groupRevokeInvite(m.chat)
    return m.reply('_¡El enlace de invitación del grupo ha sido reestablecido exitosamente!_')
  } catch (e) {
    console.error(e)
    return m.reply('_Ocurrió un error al intentar reestablecer el enlace._')
  }
}

handler.command = ['resetlink', 'revoke', 'restablecer', 'nuevolink']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
