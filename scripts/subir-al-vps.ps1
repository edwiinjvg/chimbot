param(
  [Parameter(Mandatory = $true)][string]$Ip,
  [string]$Usuario = 'root',
  [switch]$SinRevisar
)

$ErrorActionPreference = 'Stop'
$bot = Split-Path -Parent $PSScriptRoot
Set-Location $bot

foreach ($programa in 'ssh', 'scp', 'tar') {
  if (-not (Get-Command $programa -ErrorAction SilentlyContinue)) {
    Write-Host "Falta $programa. Actívalo en Configuración > Sistema > Características opcionales > Cliente OpenSSH." -ForegroundColor Red
    exit 1
  }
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

foreach ($archivo in 'config.js', 'auth\creds.json') {
  if (-not (Test-Path $archivo)) {
    Write-Host "No encuentro $archivo en $bot" -ForegroundColor Red
    exit 1
  }
}

$incluir = @('config.js', 'auth')
if (Test-Path 'lib\database\database.json') { $incluir += 'lib/database/database.json' }

$paquete = Join-Path $env:TEMP 'chimbot-privado.tgz'
$instalador = Join-Path $env:TEMP 'instalar-vps.sh'
$destino = "$Usuario@$Ip"
$opciones = @('-o', 'StrictHostKeyChecking=accept-new')

try {
  Write-Host 'Empaquetando config.js, la sesión y la base de datos...' -ForegroundColor Cyan
  & tar -czf $paquete @incluir
  if ($LASTEXITCODE -ne 0) { throw 'No se pudieron empaquetar los archivos.' }

  $texto = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'instalar-vps.sh')) -replace "`r`n", "`n"
  [IO.File]::WriteAllText($instalador, $texto, (New-Object Text.UTF8Encoding $false))

  Write-Host "Subiendo los archivos a $Ip. Escribe la contraseña del VPS cuando la pida (no se ve mientras escribes)." -ForegroundColor Cyan
  & scp @opciones $paquete $instalador "${destino}:"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudieron subir los archivos.' }

  $sudo = if ($Usuario -eq 'root') { '' } else { 'sudo ' }
  $remoto = $sudo + 'bash ~/instalar-vps.sh ~/chimbot-privado.tgz; codigo=$?; rm -f ~/instalar-vps.sh; exit $codigo'
  Write-Host 'Instalando todo en el VPS. Pide la contraseña otra vez y tarda unos minutos.' -ForegroundColor Cyan
  & ssh @opciones -t $destino $remoto
  if ($LASTEXITCODE -ne 0) { throw 'La instalación en el VPS falló, revisa los mensajes de arriba.' }
}
finally {
  Remove-Item $paquete, $instalador -Force -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host 'Listo: ChimBot quedó corriendo en el VPS.' -ForegroundColor Green
Write-Host 'No vuelvas a prender el bot en esta PC: si dos copias usan la misma sesión, WhatsApp desconecta una (error 440).' -ForegroundColor Yellow
Write-Host "Para ver lo que hace el bot: ssh $destino pm2 logs chimbot"
