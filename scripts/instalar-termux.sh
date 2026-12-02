#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

REPO="${REPO:-https://github.com/edwiinjvg/chimbot.git}"
DIR="${DIR:-$HOME/chimbot}"
PAQUETE="chimbot-privado.tgz"

paso() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
ok() { printf '\033[1;32m✔ %s\033[0m\n' "$1"; }
aviso() { printf '\033[1;33m⚠ %s\033[0m\n' "$1"; }

if [ -z "${PREFIX:-}" ] || [ "${PREFIX#*com.termux}" = "$PREFIX" ]; then
  echo "Este script es para Termux en Android."
  exit 1
fi

paso "Pidiendo permiso para leer tus Descargas"
if [ ! -d "$HOME/storage/downloads" ]; then
  termux-setup-storage || true
  for _ in $(seq 1 90); do
    [ -d "$HOME/storage/downloads" ] && break
    sleep 1
  done
fi
if [ -d "$HOME/storage/downloads" ]; then
  ok "Permiso concedido"
else
  aviso "Sin permiso de almacenamiento: no voy a poder leer $PAQUETE de tus Descargas"
fi

export DEBIAN_FRONTEND=noninteractive

paso "Actualizando Termux"
apt-get update -y
apt-get -y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold full-upgrade

paso "Instalando los programas que usa el bot"
nodo=nodejs-lts
if dpkg -s nodejs >/dev/null 2>&1; then
  nodo=""
fi
apt-get install -y git $nodo ffmpeg python libvips clang make pkg-config binutils ttf-dejavu tar
ok "Node $(node --version)"

paso "Instalando yt-dlp"
pip install -U yt-dlp yt-dlp-ejs || pip install -U --break-system-packages yt-dlp yt-dlp-ejs
mkdir -p "$HOME/.config/yt-dlp"
echo "--js-runtimes node" >"$HOME/.config/yt-dlp/config"
ok "yt-dlp $(yt-dlp --version)"

paso "Descargando ChimBot de GitHub"
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" update-index --skip-worktree config.js 2>/dev/null || true
  git -C "$DIR" pull --ff-only
else
  git clone "$REPO" "$DIR"
fi
cd "$DIR"
git update-index --skip-worktree config.js 2>/dev/null || true
ok "Código en $DIR"

paso "Instalando las dependencias (sharp se compila en el celular y tarda unos minutos)"
mkdir -p "$HOME/.gyp"
echo "{'variables':{'android_ndk_path':''}}" >"$HOME/.gyp/include.gypi"
npm install --omit=dev --ignore-scripts
npm install --omit=dev --no-save node-addon-api node-gyp
if npm rebuild sharp && node -e "require('sharp')" >/dev/null 2>&1; then
  ok "sharp compilado con la libvips de Termux"
else
  aviso "No se pudo compilar sharp; uso su versión WebAssembly, que no escribe texto en las imágenes"
  npm install --omit=dev --no-save @img/sharp-wasm32
  node -e "require('sharp')" >/dev/null
fi

paquete=""
for p in "$HOME/storage/downloads/$PAQUETE" "$HOME/$PAQUETE"; do
  if [ -f "$p" ]; then
    paquete="$p"
    break
  fi
done
if [ -n "$paquete" ]; then
  paso "Poniendo tu config.js, la sesión y la base de datos"
  if tar -tzf "$paquete" | grep -q '^auth/'; then
    rm -rf "$DIR/auth"
  fi
  tar -xzf "$paquete" -C "$DIR"
  rm -f "$paquete"
  ok "Archivos privados en su lugar (borré $PAQUETE de Descargas porque trae tus keys)"
else
  aviso "No encontré $PAQUETE en Descargas: se usa el config.js de GitHub y hay que vincular el número"
fi

paso "Configurando pm2 y el arranque automático"
npm install -g pm2 >/dev/null
mkdir -p "$HOME/.termux/boot"
cat >"$HOME/.termux/boot/chimbot" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
pip install -U yt-dlp yt-dlp-ejs >/dev/null 2>&1
cd "$DIR" && pm2 resurrect
EOF
chmod 700 "$HOME/.termux/boot/chimbot"
termux-wake-lock || true
ok "Termux queda despierto y el bot se prende solo al reiniciar el celular (si instalaste Termux:Boot)"

paso "Probando YouTube desde el celular"
prueba=$(yt-dlp --simulate -f 'bestaudio[ext=m4a]' --print id 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' 2>&1 || true)
if printf '%s\n' "$prueba" | grep -qx 'dQw4w9WgXcQ'; then
  ok "YouTube funciona"
else
  aviso "No pude confirmar que YouTube funcione: $(printf '%s\n' "$prueba" | tail -n 1)"
fi

if [ -f "$DIR/auth/creds.json" ]; then
  paso "Prendiendo ChimBot"
  pm2 delete chimbot >/dev/null 2>&1 || true
  pm2 start index.js --name chimbot --cwd "$DIR" --time >/dev/null
  pm2 save >/dev/null
  sleep 15
  pm2 logs chimbot --lines 25 --nostream || true
  ok "ChimBot está corriendo"
else
  aviso "Falta vincular el número"
  if [ -z "$paquete" ]; then
    echo "0. Pon tus números y keys en config.js: nano $DIR/config.js"
  fi
  echo "1. Corre: cd $DIR && npm run pairing"
  echo "2. Escribe el número del bot con código de país, por ejemplo 573001234567"
  echo "3. En WhatsApp: Dispositivos vinculados > Vincular dispositivo > Vincular con el número de teléfono, y pon el código"
  echo "4. Cuando el bot diga que se conectó, ciérralo con Ctrl+C"
  echo "5. Préndelo con: pm2 start index.js --name chimbot --time && pm2 save"
fi

cat <<EOF

Falta configurar el celular para que Android no cierre el bot:
  - Ajustes > Apps > Termux > Ahorro de batería > Sin restricciones
  - En Xiaomi y Redmi: activa también Inicio automático y bloquea Termux en Recientes
  - Android 14 o más nuevo: en Opciones de desarrollador activa "Desactivar restricciones de procesos secundarios"

Comandos útiles:
  pm2 logs chimbot      ver lo que hace el bot (sal con Ctrl+C)
  pm2 restart chimbot   reiniciarlo
  pm2 stop chimbot      apagarlo
  pm2 start chimbot     prenderlo otra vez
EOF
