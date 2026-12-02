<p align="center">
  <img src="storage/img/menu.jpg" alt="ChimBot" width="85%">
</p>

<h1 align="center">𝓒𝓱𝓲𝓶𝓑𝓸𝓽 🌵</h1>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=3000&pause=1200&color=CE1126&center=true&vCenter=true&width=600&lines=Bot+de+WhatsApp+multi-dispositivo+hecho+con+Baileys;Econom%C3%ADa%2C+casino+y+juegos;Stickers%2C+descargas+y+moderaci%C3%B3n+de+grupos" alt="Bot de WhatsApp creado con Baileys: economía, casino, juegos, stickers, descargas y moderación de grupos.">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/versión-3.0.0-FCD116?style=for-the-badge" alt="Versión">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/Baileys-7-003893?style=for-the-badge" alt="Baileys 7">
</p>

<p align="center">
  <a href="https://chat.whatsapp.com/DAhJ6NbqwgG7YjuMZuYsZ3"><img src="https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp"></a>
  <a href="https://www.instagram.com/edwinnjvg"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram"></a>
  <a href="https://www.tiktok.com/@edwinjvg"><img src="https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white" alt="TikTok"></a>
</p>

<p align="center">
  <a href="https://github.com/edwiinjvg/chimbot/issues/new?labels=bug"><img src="https://img.shields.io/badge/Reportar_un_error-CE1126?style=flat-square" alt="Reportar un error"></a>
  <a href="https://github.com/edwiinjvg/chimbot/issues/new?labels=enhancement"><img src="https://img.shields.io/badge/Sugerir_algo-003893?style=flat-square" alt="Sugerir algo"></a>
</p>

---

## 𝐈𝐍𝐒𝐓𝐀𝐋𝐀𝐂𝐈𝐎𝐍 𝐃𝐄 𝐖𝐈𝐍𝐃𝐎𝐖𝐒 💻

<details>
  <summary><b>𝐑𝐞𝐪𝐮𝐢𝐬𝐢𝐭𝐨𝐬</b></summary>
<br>

| Programa | Para qué | Descarga |
|---|---|---|
| **Git** | Descargar el bot | [git-scm.com](https://git-scm.com/downloads) |
| **Node.js 20 o más** | Correr el bot | [nodejs.org](https://nodejs.org/en/download) |
| **FFmpeg** | Stickers de video, notas de voz y descargas | `winget install Gyan.FFmpeg` |
| **yt-dlp** | Descargas de YouTube, TikTok, Instagram, Facebook, Pinterest y SoundCloud | `winget install yt-dlp.yt-dlp` |

> Después de instalar FFmpeg y yt-dlp, cierra y vuelve a abrir la terminal para que los reconozca. Puedes comprobarlo con `ffmpeg -version` y `yt-dlp --version`.
>
> Si las descargas dejan de funcionar, casi siempre se arregla actualizando yt-dlp: `yt-dlp -U`

</details>

<details>
  <summary><b>𝐏𝐚𝐬𝐨𝐬</b></summary>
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

Abre `config.js`, pon el número del bot y del owner, y arráncalo:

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
  <summary><b>𝐌𝐚𝐧𝐭𝐞𝐧𝐞𝐫 𝐞𝐧𝐜𝐞𝐧𝐝𝐢𝐝𝐨 𝐜𝐨𝐧 𝐏𝐌𝟐</b></summary>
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
  <summary><b>𝐕𝐢𝐧𝐜𝐮𝐥𝐚𝐫 𝐨𝐭𝐫𝐚 𝐯𝐞𝐳 (𝐧𝐮𝐞𝐯𝐨 𝐐𝐑 𝐨 𝐜ó𝐝𝐢𝐠𝐨)</b></summary>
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

---

## 𝐈𝐍𝐒𝐓𝐀𝐋𝐀𝐂𝐈𝐎𝐍 𝐃𝐄 𝐀𝐍𝐃𝐑𝐎𝐈𝐃 📱

> [!WARNING]
> **Todavía no está probado en un celular real.** `npm install` compila `sharp` (stickers) con la librería de Termux; si algo falla, abre un [issue](https://github.com/edwiinjvg/chimbot/issues/new?labels=bug) con el error.

<details>
  <summary><b>𝐑𝐞𝐪𝐮𝐢𝐬𝐢𝐭𝐨𝐬</b></summary>
<br>

| Programa | Para qué | Descarga |
|---|---|---|
| **Termux** | La terminal donde corre el bot | [F-Droid](https://f-droid.org/packages/com.termux/) o [GitHub](https://github.com/termux/termux-app/releases) |
| **Termux:Boot** (opcional) | Prende el bot solo cuando reinicias el celular | [F-Droid](https://f-droid.org/packages/com.termux.boot/) o [GitHub](https://github.com/termux/termux-boot/releases) |

> Instala los dos desde el mismo sitio (los dos de F-Droid o los dos de GitHub), **no desde Play Store**.

</details>

<details>
  <summary><b>𝐏𝐚𝐬𝐨𝐬</b></summary>
<br>

Dale permiso a Termux para leer tus archivos:

```bash
termux-setup-storage
```

Instala lo que necesita el bot:

```bash
pkg update -y && pkg upgrade -y && pkg install -y git nodejs-lts ffmpeg python libvips clang make pkg-config
```

Instala yt-dlp para las descargas:

```bash
pip install yt-dlp yt-dlp-ejs
```

Descarga el bot e instala sus dependencias:

```bash
git clone https://github.com/edwiinjvg/chimbot && cd chimbot
export GYP_DEFINES="android_ndk_path=''"
npm install
```

> La primera vez `npm install` tarda unos minutos porque compila `sharp` (stickers) en el celular. La línea de `GYP_DEFINES` es para que esa compilación no falle en Android.

Si el bot ya funcionaba en tu PC, trae su configuración, la sesión y la base de datos para no vincular otra vez:

1. Cierra el bot en la PC y, en PowerShell dentro de su carpeta, corre `powershell -ExecutionPolicy Bypass -File .\scripts\empaquetar-privado.ps1`.
2. Copia `chimbot-privado.tgz` (queda en tu carpeta Descargas) a la carpeta **Download** del celular con el cable USB.
3. En Termux, dentro de la carpeta del bot:

```bash
tar -xzf ~/storage/downloads/chimbot-privado.tgz && rm ~/storage/downloads/chimbot-privado.tgz
```

> No mandes ese archivo por WhatsApp ni lo subas a la nube: trae tus API keys. Y desde ese momento no prendas el bot en la PC, porque las dos copias se pelearían por la sesión. Si es tu primera vez, en cambio, pon tus números y keys con `nano config.js`.

Arráncalo:

```bash
npm start
```

> Si te pide vincular, elige **1** (código de 8 dígitos): el QR no se puede escanear desde el mismo celular.

</details>

<details>
  <summary><b>𝐀𝐣𝐮𝐬𝐭𝐞𝐬 𝐝𝐞𝐥 𝐜𝐞𝐥𝐮𝐥𝐚𝐫</b></summary>
<br>

Sin esto, Android cierra el bot cuando apagas la pantalla o mientras hace stickers y descargas:

- **Batería:** Ajustes → Apps → Termux → Ahorro de batería → **Sin restricciones**.
- **Xiaomi y Redmi:** en la misma pantalla activa **Inicio automático**, y bloquea Termux en las apps recientes con el candado.
- **Android 14 o más nuevo:** activa las Opciones de desarrollador y enciende **Desactivar restricciones de procesos secundarios** (en inglés, *Disable child process restrictions*). Sin esto, Android corta ffmpeg y yt-dlp con el error `signal 9`.

</details>

<details>
  <summary><b>𝐌𝐚𝐧𝐭𝐞𝐧𝐞𝐫 𝐞𝐧𝐜𝐞𝐧𝐝𝐢𝐝𝐨</b></summary>
<br>

Cuando veas que responde, ciérralo con <kbd>Ctrl</kbd> + <kbd>C</kbd> y déjalo corriendo con PM2, que lo revive si se cae:

```bash
termux-wake-lock && npm i -g pm2 && pm2 start index.js --name chimbot && pm2 save
```

Para que se prenda solo al reiniciar el celular, instala Termux:Boot, ábrelo una vez y corre:

```bash
mkdir -p ~/.termux/boot && printf '#!/data/data/com.termux/files/usr/bin/sh\ntermux-wake-lock\ncd ~/chimbot && pm2 resurrect\n' > ~/.termux/boot/chimbot && chmod 700 ~/.termux/boot/chimbot
```

| Comando | Qué hace |
|---|---|
| `pm2 logs chimbot` | Ver lo que hace el bot |
| `pm2 restart chimbot` | Reiniciarlo |
| `pm2 stop chimbot` | Apagarlo |
| `pm2 start chimbot` | Prenderlo otra vez |

> ¿Prefieres que todo esto lo haga un script? Dentro de la carpeta del bot corre `bash scripts/instalar-termux.sh`.

</details>

<details>
  <summary><b>𝐕𝐢𝐧𝐜𝐮𝐥𝐚𝐫 𝐨𝐭𝐫𝐚 𝐯𝐞𝐳 (𝐧𝐮𝐞𝐯𝐨 𝐜ó𝐝𝐢𝐠𝐨)</b></summary>
<br>

```bash
pm2 stop chimbot && cd ~/chimbot && rm -rf auth && npm run pairing
```

Cuando diga que se conectó, ciérralo con <kbd>Ctrl</kbd> + <kbd>C</kbd> y vuelve a prenderlo con `pm2 start chimbot`.

> La base de datos no se borra: los usuarios conservan sus monedas y niveles.

</details>

---

## 𝐀𝐔𝐓𝐎𝐑 𝐃𝐄𝐋 𝐁𝐎𝐓 

[![Edwin](https://github.com/edwiinjvg.png?size=100)](https://www.instagram.com/edwinnjvg)
