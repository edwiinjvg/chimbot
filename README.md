# Chimbot (v3)

Bot de WhatsApp Multi-Dispositivo con Baileys. Requisitos: Node.js 20+, `ffmpeg` en el PATH (stickers de video, `.tovideo` y descargas) y `yt-dlp` (descargas: `winget install yt-dlp.yt-dlp`).

```bash
npm install
npm start          # pregunta: código de vinculación o QR
npm run pairing    # directo con código
npm run qr         # directo con QR
```

Edita `config.js`: pon el número del bot y el tuyo (owner), y si quieres cambia el nombre, los prefijos, los stickers y los mensajes. La sesión queda en `auth/` y la base de datos en `lib/database/database.json`.

## Comandos

| Categoría | Comandos |
|---|---|
| Grupos | `open close promote demote kick setname setdesc setpp delete hidetag link resetlink warn unwarn warnlist mute unmute setwelcome setbye on off` |
| Economía | `daily work mine mine2 mine3 bank guardar retirar transfer rob bal` |
| Casino | `jackpot raspadita raspar ruleta dados cf ppt` (y `cf/dados/ppt @user` para retar; `elegir` por privado en ppt) |
| Perfil | `reg unreg id perfil level lid` |
| Juegos | `acertijo pista ttt chiste verdad reto vor sorteo top meme cr7 messi` (`ttt`: tres en raya contra el bot o contra otro usuario, con apuesta opcional; se juega escribiendo un número del 1 al 9) |
| Parejas | `pareja aceptar rechazar terminar mipareja parejas` |
| Acciones | `abrazar besar bofetada golpear luchar matar` |
| Porcentajes | `gay lesbiana imbecil gilipollas` |
| Descargas | `play play2 ytmp3 ytmp4 tiktok fb ig apk` |
| Buscadores | `imagen pinterest ytsearch` |
| Efectos | `simp horny wasted carcel passed comunista triggered corazon arcoiris vidrio byn invertir sepia pixelar borroso` (sobre la foto de perfil de quien mencionas o respondes, o sobre una imagen) y `tweet ytcomment oogway estupido mentiroso` (con texto); usan some-random-api (`plugins/maker-efectos.js`) |
| Stickers | `s stickeraudio (sa) ttp attp qc toimg tovideo wm` (`sa`: sticker que suena al tocarlo; con un video usa su sonido, con una foto o sticker espera un audio) |
| Herramientas | `tourl` (imagen/video/sticker/audio a link, en catbox.moe), `tts` (texto a nota de voz, con la voz de Google; `.tts` solo muestra las voces: acentos y efectos como robot o ardilla) |
| +18 | `fuck anal blowjob ...`, fotos por categoría con su propio comando (cuestan diamantes, `ECONOMIA.fotoNsfw` en `lib/economia.js`) (un comando por cada archivo de `storage/data/nsfw/`: `nsfw-X.json` → `.X`, fotos reales (`tetas pene booty bdsm cum foot furro`), y `hentai-X.json` → `.Xh`, hentai (`assh bdsmh cumh ecchih footh furroh`); los aliases están en `ALIAS` de `lib/helpers/nsfw.js`; `cum` y `leche` sin @usuario mandan la foto y con @usuario la acción): solo con `.on nsfw` en el grupo y usuarios registrados con 18 años o más |
| Owner | `restart update checkplugins addmonedas adddiamantes quitarmonedas quitardiamantes` (`.addmonedas 5000 [@user]`, `.quitarmonedas 1000 [@user]`; cortos: `add1`/`remove1` monedas, `add2`/`remove2` diamantes, `add3`/`remove3` XP) |

Los valores de la economía (premios, esperas, comisiones, XP, niveles) están todos en `lib/economia.js`.
Los acertijos, chistes, verdades/retos y la lista +18 están en `storage/data/*.json` (se pueden editar sin reiniciar).

`play`, `play2`, `ytmp3`, `ytmp4`, `tiktok`, `fb` e `ig` descargan con yt-dlp en la PC (`lib/helpers/ytdlp.js`); si dejan de funcionar, se actualiza con `yt-dlp -U`.
Los demás comandos de descargas y buscadores usan APIs de terceros (están en cada plugin); si una deja de funcionar, se cambia la URL en ese archivo.

## `.on` / `.off`

Del grupo (admins): `antilink welcome modoadmin autosticker detect antidelete antiviewonce reaction gifs nsfw`.
`reaction` (reaccionar con emojis a los mensajes, máx. uno cada 5 s por grupo) viene encendido en los grupos nuevos; `gifs` y `detect`, apagados.
Del bot (owner): `autolevelup autoread self antiprivate anticall antispam`.

## Crear un comando

Pon un archivo en `plugins/` (se carga solo y se recarga al guardar):

```js
let handler = async (m, { conn, text, args, usedPrefix, command, user, chat, settings }) => {
  user.coins += 100
  m.reply(`Ganaste 100 monedas. Total: ${user.coins}`)
}
handler.command = /^(ejemplo)$/i  // RegExp, string o array
handler.registered = true
export default handler
```

Reglas (todas opcionales): `registered`, `group`, `private`, `owner`, `nsfw`, `adult` (18 años o más), `admin`, `botAdmin`, `allowPrivate` (funciona por privado aunque esté `antiprivate`).
`handler.before = async (m, { conn, user, chat, settings }) => {...}` revisa todos los mensajes; si devuelve `true`, el mensaje ya se atendió.
Extras: `handler.coins = 50` / `handler.diamonds = 1` (costo), `handler.exp = 10` (exp que da; por defecto `expComando` de `lib/economia.js`, solo con `autolevelup` activo),
`handler.cooldown = { key: 'lastWork', time: 600000, message: ms => 'texto propio' }`.
Si el plugin devuelve `false` no se cobra, no hay cooldown ni exp.
Comandos que tardan: `await m.espera()` reacciona ⏳ (o `m.espera('🔍')` con otro emoji) y al terminar el bot pone ✅, o ❌ si el plugin falla o devuelve `false`. Los emojis están en `global.reacciones` de `config.js`.

## Datos

- `global.db.data.users[jid]`: `registered, hasRegisteredBefore, name, age, id, banned, spam, marry, coins, diamonds, bank, exp, level, role, lastDaily, lastWork, lastMine, lastMineXP, lastMine3, lastRob`
- `global.db.data.chats[jid]`: `nsfw, welcome, detect, antidelete, antiviewonce, antilink, autosticker, modoadmin, reaction, gifs, welcomeMessage, byeMessage, muted, warns`
- `global.db.data.jackpot`: pozo acumulado del jackpot
- `global.db.data.settings[botJid]`: `self, autoread, antiprivate, anticall, antispam, autolevelup`
- `m`: `reply(), react(), sender, chat, text, name, isGroup, mentionedJid, quoted, download(), isAdmin, isBotAdmin, isOwner, pn()`