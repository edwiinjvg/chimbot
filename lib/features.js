import { normalizeJid } from './helpers/jid.js'

export const botCallado = (sock, jid) =>
  global.db?.data?.chats?.[jid]?.bot === false ||
  Boolean(global.db?.data?.settings?.[normalizeJid(sock.user?.id)]?.self)

export const chatFeatures = [
  'bot',
  'reg',
  'antilink',
  'antispam',
  'autolevelup',
  'welcome',
  'modoadmin',
  'detect',
  'antidelete',
  'reaction',
  'gifs',
  'nsfw'
]

export const ownerChatFeatures = ['reg']

export const botFeatures = [
  'autoread',
  'self',
  'antiprivate',
  'anticall'
]

export const featureAliases = {
  onlyadmin: 'modoadmin',
  modohorny: 'nsfw',
  nivelup: 'autolevelup',
  delete: 'antidelete',
  gif: 'gifs'
}

export const featureMenu = [
  ['bot', 'bot'],
  ['reg', 'reg'],
  ['antilink', 'antilink'],
  ['antispam', 'antispam'],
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
  ['autoread', 'autoread'],
  ['self', 'self']
]
