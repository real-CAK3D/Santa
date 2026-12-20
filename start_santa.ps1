# Starts Santa and lets the family website reach him. Leave this window open; press Ctrl+C to stop.
# Use -LocalOnly to keep Santa on this PC (http://localhost:8765) with no internet access.
param([switch]$LocalOnly)
Set-Location $PSScriptRoot
$python = "$PSScriptRoot\.venv\Scripts\python.exe"
$linkId = [regex]::Match((Get-Content static\link.js -Raw), "LINK_ID = '(\w+)'").Groups[1].Value

function Set-SantaLink($text) {
  gh api --method PATCH "gists/$linkId" -f "files[santa-link.txt][content]=$text" --silent
  return ($LASTEXITCODE -eq 0)
}

if (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host "Santa is already running. Close the other Santa window first."; exit 1
}
$tunnel = $null
# A second Ollama for photos only, on the graphics chip. Santa still works without it, just slower with pictures.
$eyes = $null
$ollama = (Get-Command ollama -ErrorAction SilentlyContinue).Source
if ($ollama -and -not (Get-NetTCPConnection -LocalPort 11435 -State Listen -ErrorAction SilentlyContinue)) {
  New-Item -ItemType Directory -Force data | Out-Null
  $old = $env:OLLAMA_HOST, $env:OLLAMA_VULKAN, $env:OLLAMA_IGPU_ENABLE
  $env:OLLAMA_HOST = '127.0.0.1:11435'; $env:OLLAMA_VULKAN = '1'; $env:OLLAMA_IGPU_ENABLE = '1'
  $eyes = Start-Process $ollama -ArgumentList 'serve' -RedirectStandardError "$PSScriptRoot\data\eyes.log" -WindowStyle Hidden -PassThru
  $env:OLLAMA_HOST, $env:OLLAMA_VULKAN, $env:OLLAMA_IGPU_ENABLE = $old
}
$server = Start-Process $python -ArgumentList '-m','uvicorn','server:app','--host','127.0.0.1','--port','8765','--no-access-log' -NoNewWindow -PassThru
try {
  Write-Host "Waking Santa up (about 30 seconds)..."
  $awake = $false
  for ($i = 0; $i -lt 90 -and -not $server.HasExited; $i++) {
    try { $null = Invoke-RestMethod http://127.0.0.1:8765/api/ping -TimeoutSec 2; $awake = $true; break } catch { Start-Sleep 2 }
  }
  if (-not $awake) { Write-Host "Santa could not start. The reason is in the messages above."; exit 1 }
  Write-Host "`nSanta is awake on this PC:  http://localhost:8765"

  if (-not $LocalOnly) {
    $exe = "$PSScriptRoot\tools\cloudflared.exe"
    New-Item -ItemType Directory -Force data | Out-Null
    $log = "$PSScriptRoot\data\tunnel.log"
    $tunnel = Start-Process $exe -ArgumentList 'tunnel','--no-autoupdate','--url','http://127.0.0.1:8765' -RedirectStandardError $log -WindowStyle Hidden -PassThru
    $url = ''
    for ($i = 0; $i -lt 40 -and -not $url; $i++) {
      Start-Sleep 1
      $url = [regex]::Match((Get-Content $log -Raw -ErrorAction SilentlyContinue), 'https://[a-z0-9]+(-[a-z0-9]+)+\.trycloudflare\.com').Value
    }
    if ($url -and (Set-SantaLink $url)) { Write-Host "Santa is awake for the family: https://santa2you.vercel.app" }
    else { Write-Host "The website could not be connected, but Santa still works on this PC. Close this window and try again." }
  }
  Write-Host "Keep this window open and the PC awake. Press Ctrl+C when Santa is done."
  while (-not $server.HasExited) { Start-Sleep 2 }
}
finally {
  if ($eyes -and -not $eyes.HasExited) { taskkill /PID $eyes.Id /T /F 2>$null | Out-Null }
  if ($tunnel) { $null = Set-SantaLink 'offline'; Stop-Process -Id $tunnel.Id -ErrorAction SilentlyContinue }
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
}
