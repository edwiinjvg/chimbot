// Reglas que un plugin puede pedir:
//   registered, group, private, owner, nsfw, adult (18 años o más), admin (o groupAdmin), botAdmin
// Los mensajes salen de global.messages (config.js).
export function validatePlugin({ plugin, m, user, chat, settings }) {
  const msg = global.messages

  if (!m.isGroup && settings.antiprivate && !m.isOwner && !plugin.allowPrivate)
    return msg.antiprivate

  if (plugin.owner && !m.isOwner)
    return msg.owner

  if (plugin.group && !m.isGroup)
    return msg.group

  if (plugin.private && m.isGroup)
    return msg.private

  if (plugin.registered && !user.registered)
    return msg.registered

  if (plugin.nsfw && !chat.nsfw)
    return msg.nsfw

  // Mayores de 18 (la edad se guarda al registrarse; sin registro cuenta como menor)
  if (plugin.adult && !(user.registered && user.age >= 18))
    return msg.adult

  if ((plugin.admin || plugin.groupAdmin) && !(m.isAdmin || m.isOwner))
    return msg.admin

  if (plugin.botAdmin && !m.isBotAdmin)
    return msg.botAdmin

  return null
}