<p align="center">
  <img src="storage/img/menu.jpg" alt="Chimbot" width="85%">
</p>

<h1 align="center">Chimbot</h1>

<p align="center">
  <b>Bot de WhatsApp multi-dispositivo hecho con Baileys: economía, casino, juegos, stickers, descargas y moderación de grupos.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/versión-3.0.0-FCD116?style=for-the-badge" alt="Versión">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/Baileys-7-003893?style=for-the-badge" alt="Baileys 7">
  <img src="https://img.shields.io/badge/WhatsApp-Multi--Device-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp">
</p>

<p align="center">
  <a href="https://github.com/edwiinjvg/chimbot/issues/new?labels=bug"><img src="https://img.shields.io/badge/Reportar_un_error-CE1126?style=flat-square" alt="Reportar un error"></a>
  <a href="https://github.com/edwiinjvg/chimbot/issues/new?labels=enhancement"><img src="https://img.shields.io/badge/Sugerir_algo-003893?style=flat-square" alt="Sugerir algo"></a>
</p>

---

<details>
  <summary><b>✨ Qué trae</b></summary>
<br>

| | |
|---|---|
| 💰 **Economía** | Monedas, diamantes, banco, trabajos, minería, robos, transferencias y niveles con XP. |
| 🎰 **Casino** | Jackpot con pozo acumulado, raspadita, ruleta, dados, cara o cruz y piedra, papel o tijera; los tres últimos también como reto contra otro usuario. |
| 🎮 **Juegos** | Acertijos, tres en raya (contra el bot o contra otra persona), verdad o reto, sorteos, tops, parejas y porcentajes. |
| 🧩 **Stickers** | Stickers de imagen y video, stickers con sonido, texto a sticker, citas (`qc`) y cambio de pack y autor. |
| 🎨 **Efectos** | Más de 20 efectos sobre fotos de perfil o imágenes: wasted, cárcel, simp, tweet falso y más. |
| ⬇️ **Descargas** | YouTube, TikTok, Facebook e Instagram con yt-dlp, y APKs. |
| 👥 **Grupos** | Bienvenidas, antilink, advertencias, silenciar usuarios, avisos de cambios en el grupo y más. |
| 🔞 **+18** | Opcional y apagado por defecto; solo para usuarios registrados con 18 años o más. |

</details>

---

## 💻 Instalación en Windows

<details>
  <summary><b>Requisitos</b></summary>
<br>

| Programa | Para qué | Descarga |
|---|---|---|
| **Git** | Descargar el bot | [git-scm.com](https://git-scm.com/downloads) |
| **Node.js 20 o más** | Correr el bot | [nodejs.org](https://nodejs.org/en/download) |
| **FFmpeg** | Stickers de video, notas de voz y descargas | `winget install Gyan.FFmpeg` |
| **yt-dlp** | Descargas de YouTube, TikTok, Facebook e Instagram | `winget install yt-dlp.yt-dlp` |

> Después de instalar FFmpeg y yt-dlp, cierra y vuelve a abrir la terminal para que los reconozca. Puedes comprobarlo con `ffmpeg -version` y `yt-dlp --version`.

</details>

<details open>
  <summary><b>Pasos</b></summary>
<br>

```bash
git clone https://github.com/edwiinjvg/chimbot
```

```bash
cd chimbot
```

```bash
npm install
```

Abre `config.js`, pon el número del bot y el tuyo (ver [Configuración](#%EF%B8%8F-configuración)) y arráncalo:

```bash
npm start
```

Te pregunta si quieres vincular con **código de 8 dígitos** o con **QR**. En WhatsApp: *Dispositivos vinculados → Vincular un dispositivo*.

| Comando | Qué hace |
|---|---|
| `npm start` | Pregunta cómo vincular (solo la primera vez) |
| `npm run pairing` | Vincula directo con código |
| `npm run qr` | Vincula directo con QR |

</details>

<details>
  <summary><b>Mantenerlo encendido con PM2</b></summary>
<br>

PM2 reinicia el bot solo si se cae y lo deja corriendo aunque cierres la terminal.

```bash
npm i -g pm2
```

```bash
pm2 start index.js --name chimbot
```

| Comando | Qué hace |
|---|---|
| `pm2 logs chimbot` | Ver lo que está pasando |
| `pm2 restart chimbot` | Reiniciarlo |
| `pm2 stop chimbot` | Detenerlo |
| `pm2 delete chimbot` | Quitarlo de PM2 |

> La primera vinculación hazla con `npm start`, porque PM2 no muestra bien el QR ni deja escribir.

</details>

<details>
  <summary><b>Vincular otra vez (nuevo QR o código)</b></summary>
<br>

Detén el bot, borra la carpeta `auth/` y arráncalo de nuevo:

```powershell
Remove-Item -Recurse -Force auth
```

```bash
npm start
```

> La base de datos (`lib/database/database.json`) no se borra: los usuarios conservan sus monedas y niveles.

</details>

<details>
  <summary><b>📱 Termux (Android)</b></summary>
<br>

> [!WARNING]
> **No está probado en Termux.** Debería funcionar, pero `sharp` (stickers) a veces da problemas en Android. Si algo falla, abre un [issue](https://github.com/edwiinjvg/chimbot/issues/new?labels=bug) con el error.

```bash
termux-setup-storage
```

```bash
pkg update && pkg upgrade && pkg install -y git nodejs-lts ffmpeg python
```

```bash
pip install yt-dlp
```

```bash
git clone https://github.com/edwiinjvg/chimbot && cd chimbot && npm install
```

```bash
npm start
```

</details>

---

## ⚙️ Configuración

Todo se cambia en `config.js`:

| Opción | Qué es |
|---|---|
| `bot.name` | Nombre del bot (sale en el menú y en los mensajes) |
| `bot.number` | Número del bot, con código de país y sin `+` (ej. `573001234567`) |
| `owner` | Tu nombre y número. Para varios owners: `[{ name, number }, ...]` |
| `prefixes` | Prefijos de los comandos (por defecto `. ! # / ? *`) |
| `global.messages` | Mensajes de permisos: solo admins, solo grupos, +18, etc. |
| `global.reacciones` | Emojis de espera ⏳, listo ✅ y error ❌ |
| `global.sticker` | Pack y autor de los stickers |

Los valores de la economía (premios, tiempos de espera, comisiones, XP y niveles) están en `lib/economia.js`.
Los acertijos, chistes, verdades y retos están en `storage/data/*.json`, y se pueden editar sin reiniciar.

---

## 📋 Comandos

<details>
  <summary><b>👤 Perfil</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `reg <nombre> <edad>` | Registrarse |
| `id` | Ver tu ID de registro |
| `unreg <ID>` | Borrar tu registro |
| `perfil` | Ver tu perfil |
| `level` | Ver tu nivel |
| `lid` | Ver si un usuario tiene el número visible u oculto (LID) |

</details>

<details>
  <summary><b>💰 Economía</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `bal` | Ver tus monedas, diamantes y banco |
| `daily` | Premio diario |
| `work` | Trabajar por monedas |
| `mine` · `mine2` · `mine3` | Minar monedas, XP o diamantes |
| `bank` · `guardar` · `retirar` | Banco (lo guardado no se puede robar) |
| `transfer <cantidad> @user` | Pasarle monedas a alguien |
| `rob @user` | Intentar robarle a alguien |

</details>

<details>
  <summary><b>🎰 Casino</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `jackpot <apuesta>` | Tragamonedas con pozo acumulado |
| `raspadita` · `raspar` | Comprar y raspar una raspadita |
| `ruleta <color> <apuesta>` | Ruleta |
| `dados <apuesta>` | Dados contra el bot |
| `cf <cara/cruz> <apuesta>` | Cara o cruz |
| `ppt <jugada> <apuesta>` | Piedra, papel o tijera |
| `cf` · `dados` · `ppt @user` | Retar a otro usuario (en `ppt` se elige por privado con `elegir`) |

</details>

<details>
  <summary><b>🎮 Juegos y diversión</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `acertijo` · `pista` | Adivinanzas con premio |
| `ttt` | Tres en raya contra el bot (`ttt bot facil`) o contra alguien (`ttt @user 500`) |
| `verdad` · `reto` · `vor` | Verdad o reto |
| `chiste` · `meme` · `cr7` · `messi` | Para reírse un rato |
| `sorteo <premio>` · `top <texto>` | Sorteos y tops del grupo |
| `gay` · `lesbiana` · `imbecil` · `gilipollas` | Porcentajes al azar |
| `ship @user` | Compatibilidad con alguien |
| `pareja` · `aceptar` · `rechazar` · `terminar` · `mipareja` · `parejas` | Parejas del grupo |
| `abrazar` · `besar` · `bofetada` · `golpear` · `luchar` · `matar` | Acciones con GIF |

</details>

<details>
  <summary><b>🧩 Stickers</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `s` | Imagen o video a sticker |
| `sa` | Sticker que suena al tocarlo (con un video usa su sonido; con una foto espera un audio) |
| `ttp` · `attp <texto>` | Texto a sticker |
| `qc <texto>` | Sticker de cita estilo chat |
| `toimg` · `tovideo` | Sticker a imagen o video |
| `wm <pack> \| <autor>` | Cambiar el pack y el autor de un sticker |

</details>

<details>
  <summary><b>🎨 Efectos</b></summary>
<br>

Sobre la foto de perfil de quien mencionas o respondes, o sobre una imagen:

`simp` `horny` `wasted` `carcel` `passed` `comunista` `triggered` `corazon` `arcoiris` `vidrio` `byn` `invertir` `sepia` `pixelar` `borroso`

Con texto: `tweet` `ytcomment` `oogway` `estupido` `mentiroso`

</details>

<details>
  <summary><b>⬇️ Descargas, buscadores y herramientas</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `play` · `play2 <texto o link>` | Audio o video de YouTube |
| `tiktok` · `fb` · `ig <link>` | Videos de redes sociales |
| `apk <nombre>` | Descargar una app |
| `ytsearch <texto>` | Buscar en YouTube y elegir cuál descargar |
| `imagen` · `pinterest <texto>` | Buscar imágenes |
| `tourl` | Subir una imagen, video o audio y obtener el link |
| `tts [voz] <texto>` | Texto a nota de voz (`tts` solo muestra las voces y efectos) |

> Si las descargas dejan de funcionar, casi siempre se arregla actualizando yt-dlp: `yt-dlp -U`

</details>

<details>
  <summary><b>👥 Grupos (admins)</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `open` · `close` | Abrir o cerrar el grupo |
| `admin` · `unadmin @user` | Dar o quitar admin |
| `kick @user` | Sacar a alguien |
| `warn` · `unwarn` · `warnlist` | Advertencias |
| `mute` · `unmute @user` | Borrar los mensajes de alguien |
| `hidetag <texto>` | Mencionar a todos sin que se vean los @ |
| `delete` | Borrar un mensaje (respondiéndolo) |
| `setname` · `setdesc` · `setpp` | Cambiar nombre, descripción o foto del grupo |
| `setwelcome` · `setbye` | Mensajes de bienvenida y despedida |
| `link` · `resetlink` | Ver o cambiar el link del grupo |

</details>

<details>
  <summary><b>🔞 +18</b></summary>
<br>

Solo funcionan con `.on nsfw` en el grupo y para usuarios registrados con 18 años o más.

- **Acciones:** `fuck` `anal` `blowjob` `sixnine` `cum` `grabboobs` `spank` `suckboobs` `yuri`
- **Fotos por categoría:** cada archivo de `storage/data/nsfw/` es un comando (`nsfw-X.json` → `.X`, `hentai-X.json` → `.Xh`). Cada foto cuesta diamantes (`fotoNsfw` en `lib/economia.js`). Los alias están en `lib/helpers/nsfw.js`.

</details>

<details>
  <summary><b>👑 Owner</b></summary>
<br>

| Comando | Qué hace |
|---|---|
| `add1` · `add2` · `add3 <cantidad> [@user]` | Dar monedas, diamantes o XP |
| `remove1` · `remove2` · `remove3 <cantidad> [@user]` | Quitar monedas, diamantes o XP |
| `add` · `remove` | Ver la ayuda de los comandos anteriores |
| `restart` | Reiniciar el bot |
| `update` | Actualizar desde GitHub (`git pull`) |
| `checkplugins` | Revisar que todos los plugins carguen |

</details>

---

## 🔧 `.on` / `.off`

| Del grupo (admins) | Del bot (owner) |
|---|---|
| `antilink` `welcome` `onlyadmin` `autosticker` `detect` `antidelete` `antiviewonce` `reaction` `gifs` `nsfw` | `autolevelup` `autoread` `self` `antiprivate` `anticall` `antispam` |

En los grupos nuevos `reaction` viene encendido y `gifs`, `detect` y `nsfw` apagados. Escribe `.on` solo para ver la lista con su estado.

---

## 🛠️ Crear un comando

<details>
  <summary><b>Ejemplo y reglas</b></summary>
<br>

Pon un archivo en `plugins/`: se carga solo y se recarga al guardarlo, sin reiniciar el bot.

```js
let handler = async (m, { conn, text, args, usedPrefix, command, user, chat, settings }) => {
  user.coins += 100
  m.reply(`_Ganaste *100* monedas, ahora tienes *${user.coins}*._ 🪙`)
}

handler.command = ['ejemplo']   // array, string o RegExp
handler.registered = true

export default handler
```

**Reglas (opcionales):** `registered`, `group`, `private`, `owner`, `admin`, `botAdmin`, `nsfw`, `adult` (18+), `allowPrivate` (funciona por privado aunque esté `antiprivate`).

**Extras:**
- `handler.coins = 50` / `handler.diamonds = 1`: lo que cuesta usarlo.
- `handler.exp = 10`: XP que da (con `autolevelup` activo).
- `handler.cooldown = { key: 'lastWork', time: 600000 }`: tiempo de espera.
- `handler.before = async (m, { conn, user, chat }) => {...}`: revisa todos los mensajes; si devuelve `true`, el mensaje ya se atendió.
- Si el plugin devuelve `false`, no se cobra ni se aplica el tiempo de espera.
- `await m.espera()` reacciona ⏳ y al terminar el bot pone ✅, o ❌ si falla.

</details>

<details>
  <summary><b>Datos disponibles</b></summary>
<br>

| Dónde | Qué guarda |
|---|---|
| `global.db.data.users[jid]` | `registered`, `name`, `age`, `coins`, `diamonds`, `bank`, `exp`, `level`, `role`, `marry`, tiempos de espera… |
| `global.db.data.chats[jid]` | Funciones `.on`/`.off` del grupo, `welcomeMessage`, `byeMessage`, `muted`, `warns` |
| `global.db.data.settings[botJid]` | Funciones `.on`/`.off` del bot |
| `global.db.data.jackpot` | Pozo acumulado del jackpot |
| `m` | `reply()`, `react()`, `espera()`, `sender`, `chat`, `text`, `quoted`, `mentionedJid`, `download()`, `isAdmin`, `isOwner`… |

</details>

---

<p align="center">
  Hecho con <a href="https://github.com/WhiskeySockets/Baileys">Baileys</a>, <a href="https://github.com/yt-dlp/yt-dlp">yt-dlp</a>, <a href="https://ffmpeg.org">FFmpeg</a> y <a href="https://sharp.pixelplumbing.com">sharp</a>
  <br><br>
  <a href="https://github.com/edwiinjvg"><img src="https://github.com/edwiinjvg.png?size=80" width="80" style="border-radius:50%" alt="edwiinjvg"></a>
  <br>
  <b><a href="https://github.com/edwiinjvg">edwiinjvg</a></b>
</p>
