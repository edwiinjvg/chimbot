<p align="center">
  <img src="storage/img/menu.jpg" alt="ChimBot" width="85%">
</p>

<h1 align="center">ChimBot</h1>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=3000&pause=1200&color=CE1126&center=true&vCenter=true&width=600&lines=Bot+de+WhatsApp+multi-dispositivo+hecho+con+Baileys;Econom%C3%ADa%2C+casino+y+juegos;Stickers%2C+descargas+y+moderaci%C3%B3n+de+grupos" alt="Bot de WhatsApp multi-dispositivo hecho con Baileys: economía, casino, juegos, stickers, descargas y moderación de grupos.">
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

<details>
  <summary><b>¿Qué trae?</b></summary>
<br>

| | |
|---|---|
| 💰 **Economía** | Monedas, diamantes, banco, trabajos, minería, robos, transferencias y niveles con XP. |
| 🎰 **Casino** | Jackpot con pozo acumulado, raspadita, ruleta, dados, cara o cruz y piedra, papel o tijera; los tres últimos también como reto contra otro usuario. |
| 🎮 **Juegos** | Acertijos, tres en raya (contra el bot o contra otra persona), verdad o reto, sorteos, tops, parejas y porcentajes. |
| 🤖 **IA** | Preguntas y análisis de imágenes con Gemini (con tu propia key gratis de Google), en texto o como nota de voz, y creación de imágenes con FLUX (gratis con Cloudflare). |
| 🧩 **Stickers** | Stickers de imagen y video, stickers con sonido, texto a sticker, citas (`qc`) y cambio de pack y autor. |
| 🎨 **Efectos** | Más de 20 efectos sobre fotos de perfil o imágenes: wasted, cárcel, simp, tweet falso y más. |
| ⬇️ **Descargas** | YouTube, TikTok, Instagram, Facebook, X, Pinterest, SoundCloud y Mediafire; historias de Instagram y TikTok, y APKs. |
| 👥 **Grupos** | Bienvenidas, antilink, advertencias, silenciar usuarios, avisos de cambios en el grupo y más. |
| 🔞 **+18** | Opcional y apagado por defecto; solo para usuarios registrados con 18 años o más. |

</details>

---

## Instalación en Windows 💻

<details>
  <summary><b>Requisitos</b></summary>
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

Abre `config.js`, pon el número del bot y el tuyo, y arráncalo:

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

---

## Instalación en Android 📱

> [!WARNING]
> **Todavía no está probado en Android.** Debería funcionar, pero `sharp` (stickers) a veces da problemas en Termux. Si algo falla, abre un [issue](https://github.com/edwiinjvg/chimbot/issues/new?labels=bug) con el error.

<details>
  <summary><b>Requisitos</b></summary>
<br>

| Programa | Para qué | Descarga |
|---|---|---|
| **Termux** | La terminal donde corre el bot | [F-Droid](https://f-droid.org/packages/com.termux/) o [GitHub](https://github.com/termux/termux-app/releases) |

> Instala Termux desde F-Droid o GitHub, **no desde Play Store**: esa versión está desactualizada y falla al instalar paquetes.

</details>

<details open>
  <summary><b>Pasos</b></summary>
<br>

Dale permiso a Termux para usar el almacenamiento:

```bash
termux-setup-storage
```

Instala lo que necesita el bot (Git, Node.js, FFmpeg y Python):

```bash
pkg update -y && pkg upgrade -y && pkg install -y git nodejs-lts ffmpeg python
```

Instala yt-dlp para las descargas:

```bash
pip install yt-dlp
```

Descarga el bot e instala sus dependencias:

```bash
git clone https://github.com/edwiinjvg/chimbot && cd chimbot && npm install
```

Abre `config.js` y pon el número del bot y el tuyo:

```bash
nano config.js
```

> En `nano` se guarda con <kbd>Ctrl</kbd> + <kbd>O</kbd> y <kbd>Enter</kbd>, y se sale con <kbd>Ctrl</kbd> + <kbd>X</kbd>. En Termux la tecla Ctrl está en la barra de arriba del teclado.

Arráncalo:

```bash
npm run pairing
```

> En el celular es más fácil vincular con **código de 8 dígitos**, porque el QR no se puede escanear desde el mismo teléfono.

</details>

<details>
  <summary><b>Mantenerlo encendido</b></summary>
<br>

Evita que Android cierre Termux cuando apagas la pantalla:

```bash
termux-wake-lock
```

Si cerraste Termux o se reinició el celular, vuelve a arrancarlo así:

```bash
cd ~/chimbot && npm start
```

> También puedes usar PM2 igual que en Windows (`npm i -g pm2` y `pm2 start index.js --name chimbot`).

</details>

<details>
  <summary><b>Vincular otra vez (nuevo código)</b></summary>
<br>

```bash
cd ~/chimbot && rm -rf auth && npm run pairing
```

> La base de datos no se borra: los usuarios conservan sus monedas y niveles.

</details>

---

## *Autor del bot* 

[![Edwin](https://github.com/edwiinjvg.png?size=100)](https://www.instagram.com/edwinnjvg)
