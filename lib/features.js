import { normalizeJid } from './helpers/jid.js'

export const botCallado = (sock, jid) =>
global.db?.data?.chats?.[jid]?.bot === false ||
Boolean(global.db?.data?.settings?.[normalizeJid(sock.user?.id)]?.self)

export const chatFeatures = [
'bot',
'antilink',
'antinsfw',
'antispam',
'autolevelup',
'welcome',
'modoadmin',
'detect',
'antidelete',
'reaction',
'gifs',
'simi',
'nsfw'
]

export const botFeatures = [
'autoread',
'self',
'antiprivate',
'anticall'
]

export const featureAliases = {
antiporno: 'antinsfw',
onlyadmin: 'modoadmin',
modohorny: 'nsfw',
nivelup: 'autolevelup',
delete: 'antidelete',
gif: 'gifs'
}

export const featureMenu = [
['bot', 'bot'],
['antilink', 'antilink'],
['antinsfw', 'antinsfw'],
['antispam', 'antispam'],
['antidelete', 'antidelete'],
['autolevelup', 'autolevelup'],
['modoadmin', 'onlyadmin'],
['detect', 'detect'],
['reaction', 'reaction'],
['gifs', 'gifs'],
['simi', 'simi'],
['welcome', 'welcome'],
['nsfw', 'nsfw'],
['antiprivate', 'antiprivate'],
['anticall', 'anticall'],
['autoread', 'autoread'],
['self', 'self']
]
