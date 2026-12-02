param(
  [string]$Destino = (Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads'),
  [switch]$SinSesion,
  [switch]$SinRevisar
)

$ErrorActionPreference = 'Stop'
$bot = Split-Path -Parent $PSScriptRoot
Set-Location $bot

if (-not (Get-Command tar -ErrorAction SilentlyContinue)) {
  Write-Host 'Falta tar. Viene con Windows 10 y 11; actualiza Windows.' -ForegroundColor Red
  exit 1
}

if (-not $SinRevisar) {
  $indice = [regex]::Escape((Join-Path $bot 'index.js'))
  $abiertos = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object {
      $_.CommandLine -match '(^|[\s"])(\.[\\/])?index\.js("|\s|$)' -or $_.CommandLine -match $indice
    })
  if ($abiertos.Count) {
    Write-Host 'El bot parece estar prendido en esta PC.' -ForegroundColor Yellow
    Write-Host 'Ciérralo con Ctrl+C en su ventana y vuelve a correr este script.'
    Write-Host 'Si eso no es el bot, corre el script otra vez agregando -SinRevisar.'
    exit 1
  }
}

if (-not (Test-Path 'config.js')) {
  Write-Host "No encuentro config.js en $bot" -ForegroundColor Red
  exit 1
}

$incluir = @('config.js')
$conSesion = -not $SinSesion -and (Test-Path 'auth\creds.json')
if ($conSesion) { $incluir += 'auth' }
if (Test-Path 'lib\database\database.json') { $incluir += 'lib/database/database.json' }

if (-not (Test-Path $Destino)) { New-Item -ItemType Directory -Path $Destino | Out-Null }
$paquete = Join-Path $Destino 'chimbot-privado.tgz'
if (Test-Path $paquete) { Remove-Item $paquete -Force }

& tar -czf $paquete @incluir
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron empaquetar los archivos.' }

$tamaño = '{0:N1} MB' -f ((Get-Item $paquete).Length / 1MB)
Write-Host ''
Write-Host "Listo: $paquete ($tamaño)" -ForegroundColor Green
Write-Host "Trae: $($incluir -join ', ')"
Write-Host ''
Write-Host 'Cópialo a la carpeta Download del celular con el cable USB.'
Write-Host 'No lo mandes por WhatsApp ni lo subas a la nube: trae tus API keys.' -ForegroundColor Yellow
if ($conSesion) {
  Write-Host 'Desde ahora no prendas el bot en esta PC: si dos copias usan la misma sesión, WhatsApp desconecta una (error 440).' -ForegroundColor Yellow
}
