// Funciones que se activan/desactivan con .on / .off (o .enable / .disable)

// Por grupo (las cambian los admins del grupo)
export const chatFeatures = [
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
