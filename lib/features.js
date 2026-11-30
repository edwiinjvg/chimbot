// Funciones que se activan/desactivan con .on / .off (o .enable / .disable)
import { normalizeJid } from './helpers/jid.js'

// Los avisos automáticos (welcome, detect, antidelete) no se mandan si el bot está apagado en el grupo (.off bot) o en modo self
export const botCallado = (sock, jid) =>
  global.db?.data?.chats?.[jid]?.bot === false ||
  Boolean(global.db?.data?.settings?.[normalizeJid(sock.user?.id)]?.self)

// Por grupo (las cambian los admins del grupo)
export const chatFeatures = [
  'bot',
  'antilink',
  'welcome',
  'modoadmin',
  'detect',
  'antidelete',
  'antiviewonce',
  'reaction',
  'gifs',
  'nsfw'
]

// Globales del bot (las cambia solo el owner)
export const botFeatures = [
  'autoread',
  'self',
  'antiprivate',
  'anticall',
  'antispam',
  'autolevelup'
]

// Nombres alternativos
export const featureAliases = {
  onlyadmin: 'modoadmin',
  modohorny: 'nsfw',
  nivelup: 'autolevelup',
  delete: 'antidelete',
  gif: 'gifs'
}

// Orden y nombre con el que se muestran en .on / .off: [nombre interno, nombre visible]
export const featureMenu = [
  ['bot', 'bot'],
  ['antilink', 'antilink'],
  ['antiviewonce', 'antiviewonce'],
  ['antidelete', 'antidelete'],
  ['autolevelup', 'autolevelup'],
  ['modoadmin', 'onlyadmin'],
  ['detect', 'detect'],
  ['reaction', 'reaction'],
  ['gifs', 'gifs'],
  ['welcome', 'welcome'],
  ['nsfw', 'nsfw'],
  ['antiprivate', 'antiprivate'],
  ['anticall', 'anticall'],
  ['antispam', 'antispam'],
  ['autoread', 'autoread'],
  ['self', 'self']
]
