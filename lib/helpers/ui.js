import fs from 'fs'
import { fileURLToPath } from 'url'

const fotoPorDefecto = fileURLToPath(new URL('../../media/user.jpg', import.meta.url))

export function defaultProfilePic() {
  return fs.existsSync(fotoPorDefecto) ? fs.readFileSync(fotoPorDefecto) : null
}

export async function profileImage(sock, jid) {
  try {
    return { url: await sock.profilePictureUrl(jid, 'image') }
  } catch {
    return defaultProfilePic()
  }
}
