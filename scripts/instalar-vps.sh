#!/usr/bin/env bash
set -euo pipefail

REPO="${REPO:-https://github.com/edwiinjvg/chimbot.git}"
DIR="${DIR:-/root/chimbot}"
PRIVADO="${1:-}"

paso() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
ok() { printf '\033[1;32m✔ %s\033[0m\n' "$1"; }
aviso() { printf '\033[1;33m⚠ %s\033[0m\n' "$1"; }

if [ "$(id -u)" -ne 0 ]; then
  echo "Corre este script como root: sudo bash instalar-vps.sh"
  exit 1
fi

if ! command -v apt-get >/dev/null 2>&1; then
  echo "Este script es para Ubuntu o Debian."
  exit 1
fi

if [ -n "$PRIVADO" ] && [ ! -f "$PRIVADO" ]; then
  echo "No encuentro el paquete con tus archivos: $PRIVADO"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a
echo 'DPkg::Lock::Timeout "600";' >/etc/apt/apt.conf.d/99esperar-bloqueo

paso "Actualizando el sistema"
apt-get update -y
apt-get -y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold upgrade

paso "Instalando los programas que usa el bot"
apt-get install -y ca-certificates curl git ffmpeg cron ufw fail2ban \
  fonts-liberation fonts-dejavu-core fonts-noto-color-emoji

paso "Instalando Node.js 24"
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi
ok "Node $(node --version)"

paso "Instalando pm2"
npm install -g pm2 >/dev/null
ok "pm2 $(pm2 --version | tail -n 1)"

paso "Instalando yt-dlp"
case "$(uname -m)" in
  x86_64) binario=yt-dlp_linux ;;
  aarch64 | arm64) binario=yt-dlp_linux_aarch64 ;;
  *) binario=yt-dlp ;;
esac
curl -fsSL -o /usr/local/bin/yt-dlp "https://github.com/yt-dlp/yt-dlp/releases/latest/download/$binario"
chmod a+rx /usr/local/bin/yt-dlp
echo "--js-runtimes node" >/etc/yt-dlp.conf
cat >/etc/cron.daily/yt-dlp <<'EOF'
#!/bin/sh
/usr/local/bin/yt-dlp -U >/dev/null 2>&1 || true
EOF
chmod 755 /etc/cron.daily/yt-dlp
ok "yt-dlp $(yt-dlp --version), se actualiza solo cada día"

memoria=$(awk '/MemTotal/ { print int($2 / 1024) }' /proc/meminfo)
if [ "$memoria" -lt 2000 ] && [ -z "$(swapon --show)" ]; then
  paso "Creando 2 GB de memoria de intercambio"
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >>/etc/fstab
  ok "Swap activo"
fi

paso "Descargando ChimBot de GitHub"
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" pull --ff-only
else
  git clone "$REPO" "$DIR"
fi
cd "$DIR"
git update-index --skip-worktree config.js 2>/dev/null || true
ok "Código en $DIR"

paso "Instalando las dependencias del bot"
if [ -f package-lock.json ]; then
  npm ci --omit=dev
else
  npm install --omit=dev
fi
if node -e "require('sharp')" >/dev/null 2>&1; then
  ok "Dependencias listas"
else
  aviso "sharp no cargó, lo reinstalo para Linux"
  npm install --omit=dev --include=optional sharp
fi

if [ -n "$PRIVADO" ]; then
  paso "Poniendo tu config.js, la sesión y la base de datos"
  tar -xzf "$PRIVADO" -C "$DIR"
  rm -f "$PRIVADO"
  ok "Archivos privados en su lugar"
fi

paso "Protegiendo el servidor"
ufw allow OpenSSH >/dev/null 2>&1 || ufw allow 22/tcp >/dev/null
ufw --force enable >/dev/null
systemctl enable --now fail2ban >/dev/null 2>&1 || true
ok "Firewall activo (solo SSH abierto) y fail2ban bloqueando a quien adivine contraseñas"

paso "Configurando pm2"
pm2 install pm2-logrotate >/dev/null 2>&1 || aviso "No se pudo instalar pm2-logrotate, los registros no se van a recortar solos"
pm2 set pm2-logrotate:max_size 10M >/dev/null 2>&1 || true
pm2 set pm2-logrotate:retain 5 >/dev/null 2>&1 || true
pm2 startup systemd -u root --hp /root >/dev/null
ok "pm2 prende el bot solo si el servidor se reinicia o si el bot se cae"

paso "Probando YouTube desde este servidor"
prueba=$(yt-dlp --simulate -f 'bestaudio[ext=m4a]' --print id 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' 2>&1 || true)
if printf '%s\n' "$prueba" | grep -qx 'dQw4w9WgXcQ'; then
  ok "YouTube funciona desde este servidor"
elif printf '%s\n' "$prueba" | grep -qiE "not a bot|sign in to confirm"; then
  aviso "YouTube está bloqueando la IP de este servidor: .play y .ytmp4 van a fallar hasta que pongamos un respaldo"
else
  aviso "No pude confirmar que YouTube funcione: $(printf '%s\n' "$prueba" | tail -n 1)"
fi
if printf '%s\n' "$prueba" | grep -qi 'No supported JavaScript runtime'; then
  aviso "yt-dlp no encontró Node para resolver YouTube"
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
  aviso "No encontré la sesión (auth/creds.json), así que el bot no se prendió."
  echo "Para vincular el número aquí mismo: cd $DIR && node index.js"
  echo "Cuando ya responda, ciérralo con Ctrl+C y préndelo con: pm2 start index.js --name chimbot --cwd $DIR --time && pm2 save"
fi

cat <<EOF

Comandos útiles en el VPS:
  pm2 logs chimbot      ver lo que hace el bot (sal con Ctrl+C)
  pm2 restart chimbot   reiniciarlo
  pm2 stop chimbot      apagarlo
  pm2 start chimbot     prenderlo otra vez
EOF
