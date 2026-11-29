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
  <a href="https://chat.whatsapp.com/DAhJ6NbqwgG7YjuMZuYsZ3"><img src="https://img.shields.io/badge/Grupo_de_WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Grupo de WhatsApp"></a>
  <a href="https://www.instagram.com/edwinnjvg"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram"></a>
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

<p align="center">
  Hecho con <a href="https://github.com/WhiskeySockets/Baileys">Baileys</a>, <a href="https://github.com/yt-dlp/yt-dlp">yt-dlp</a>, <a href="https://ffmpeg.org">FFmpeg</a> y <a href="https://sharp.pixelplumbing.com">sharp</a>
  <br><br>
  <a href="https://github.com/edwiinjvg"><img src="https://github.com/edwiinjvg.png?size=80" width="80" style="border-radius:50%" alt="edwiinjvg"></a>
  <br>
  <b><a href="https://github.com/edwiinjvg">edwiinjvg</a></b>
</p>
