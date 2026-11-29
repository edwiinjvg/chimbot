import fs from 'fs'
import { fileURLToPath } from 'url'

const fotoPorDefecto = fileURLToPath(new URL('../../media/user.jpg', import.meta.url))

// No usar contextInfo.externalAdReply: WhatsApp descarta esos mensajes.

// Imagen por defecto (media/user.jpg) como Buffer, o null si no existe
export function defaultProfilePic() {
  return fs.existsSync(fotoPorDefecto) ? fs.readFileSync(fotoPorDefecto) : null
}

// Foto de perfil lista para sendMessage({ image }): { url } o Buffer o null
export async function profileImage(sock, jid) {
  try {
    return { url: await sock.profilePictureUrl(jid, 'image') }
  } catch {
    return defaultProfilePic()
  }
}
