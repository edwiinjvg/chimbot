// Funciones que se activan/desactivan con .on / .off (o .enable / .disable)

// Por grupo (las cambian los admins del grupo)
export const chatFeatures = [
  'bot',
  'antilink',
  'welcome',
  'modoadmin',
  'autosticker',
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
  ['autosticker', 'autosticker'],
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
