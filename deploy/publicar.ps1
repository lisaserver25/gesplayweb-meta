# deploy/publicar.ps1 — publica la web de meta.gestplay.pro en producción.
#
# Uso (desde la raíz del repo):
#   powershell -NoProfile -ExecutionPolicy Bypass -File deploy\publicar.ps1
#
# Requiere: deploy\.deploy.local.json (gitignored) con las credenciales.
# La infraestructura (contenedor metagest-web, rutas Traefik y certificado
# Let's Encrypt) ya está montada en el servidor; este script SOLO sincroniza
# el contenido estático y verifica. No reinicia nada.
#
# Lo que hace:
#   1. Empaqueta el sitio (tar.gz) y lo sube por SCP al public_html.
#   2. Extrae con permisos correctos.
#   3. Verifica https://meta.gestplay.pro desde fuera (200 + título).
#
# El backend del buscador (edge metagest-api) vive en el repo gestlisa_new
# (supabase/functions/metagest-api) y se despliega aparte con el CLI de Supabase.

$ErrorActionPreference = "Stop"

# ---- constantes del sitio ----
$UrlPublica     = "https://meta.gestplay.pro"
$TituloEsperado = "MetaGest"
$RemotoDir      = "/home/gestplay/web/meta.gestplay.pro/public_html"
$Contenedor     = "metagest-web"   # informativo: el nginx que sirve este contenido
$Ficheros       = @("index.html", "assets", "robots.txt")
# -------------------------------

$confPath = Join-Path $PSScriptRoot ".deploy.local.json"
if (-not (Test-Path $confPath)) {
  Write-Host "FALTA deploy\.deploy.local.json (gitignored). Contenido minimo:"
  Write-Host '{"vps":{"host":"109.205.177.189","sshUser":"root","sshKey":"C:\\Users\\nota2\\.ssh\\gestplay_deploy"}}'
  exit 1
}
$conf = Get-Content $confPath -Raw | ConvertFrom-Json
$vps = $conf.vps
if (-not $vps.sshKey) { Write-Host "FALTA vps.sshKey en .deploy.local.json"; exit 1 }
if (-not (Test-Path $vps.sshKey)) { Write-Host ("NO EXISTE la clave: " + $vps.sshKey); exit 1 }

$raiz = Split-Path $PSScriptRoot -Parent
$remote = "$($vps.sshUser)@$($vps.host)"
$sshOpts = @("-i", $vps.sshKey, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=no", "-o", "UserKnownHostsFile=NUL", "-o", "ConnectTimeout=20")

# 1) verificacion previa de conexion
& ssh @sshOpts $remote "echo SSH_OK"
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: SSH no disponible"; exit 1 }

# 2) empaquetar
$tgz = Join-Path $env:TEMP ("deploy_metagest.tar.gz")
if (Test-Path $tgz) { Remove-Item $tgz -Force }
tar -czf $tgz -C $raiz @Ficheros
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR empaquetando"; exit 1 }
Write-Host ("paquete: " + [Math]::Round((Get-Item $tgz).Length / 1KB) + " KB")

# 3) subir y extraer
$tgzRemote = "/tmp/deploy_metagest.tar.gz"
& scp @sshOpts $tgz "${remote}:$tgzRemote"
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR en scp"; exit 1 }
$cmdRemoto = "mkdir -p $RemotoDir && tar -xzf $tgzRemote -C $RemotoDir && chown -R root:root $RemotoDir && find $RemotoDir -type d -exec chmod 755 {} + && find $RemotoDir -type f -exec chmod 644 {} + && rm -f $tgzRemote && echo EXTRACT_OK"
& ssh @sshOpts $remote $cmdRemoto
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR en ssh"; exit 1 }

# 4) verificación externa
Start-Sleep -Seconds 3
try {
  $r = Invoke-WebRequest -Uri $UrlPublica -UseBasicParsing -TimeoutSec 25
  $tituloOk = ($r.Content -match $TituloEsperado)
  Write-Host ("PUBLICADO: " + $r.StatusCode + " | contenido correcto: " + $tituloOk)
  if (-not $tituloOk) { exit 1 }
} catch {
  Write-Host ("AVISO verificación externa: " + $_.Exception.Message + " (revisa el sitio manualmente)")
}
Write-Host "PUBLICACION COMPLETA"
