import fs from 'fs'
import { fileURLToPath } from 'url'

const fotoPorDefecto = fileURLToPath(new URL('../../media/user.jpg', import.meta.url))

// Ojo: no usar la tarjeta de preview (contextInfo.externalAdReply) en los mensajes:
// WhatsApp los descarta sin avisar (pas\u00f3 con los stickers y con los datos de .play).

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
