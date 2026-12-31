# Instalace modulu Atelier 3D. Spuštění: dvojklik na Instalovat.cmd, nebo
#   powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1 [-Yes] [-NoClaude]
# -Yes      na nic se neptá a použije výchozí odpovědi
# -NoClaude nezapojí modul do Claude Code
param([switch]$Yes, [switch]$NoClaude)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Write-Step($text) { Write-Host "`n== $text ==" -ForegroundColor Cyan }
function Test-Program($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }
function Confirm-Step($question) {
    if ($Yes) { return $true }
    return (Read-Host "$question [A/n]") -notmatch '^\s*n'
}
function Get-NodeMajor {
    if (-not (Test-Program "node")) { return 0 }
    return [int]((& node --version) -replace '^v(\d+).*', '$1')
}

try {
    Set-Location -LiteralPath $root

    Write-Step "Node.js"
    if ((Get-NodeMajor) -lt 24) {
        if (-not (Test-Program "winget")) { throw "Chybí Node.js 24 nebo novější a není tu ani winget. Nainstalujte ho z https://nodejs.org a spusťte instalaci znovu." }
        if (-not (Confirm-Step "Je potřeba Node.js 24 nebo novější. Nainstalovat ho teď přes winget?")) { throw "Bez Node.js 24 modul nepůjde spustit." }
        winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
        $env:Path = @([Environment]::GetEnvironmentVariable("Path", "Machine"), [Environment]::GetEnvironmentVariable("Path", "User"), $env:Path) -join ";"
        if ((Get-NodeMajor) -lt 24) { throw "Node.js 24 se nenašel ani po instalaci. Otevřete nové okno a spusťte instalaci znovu." }
    }
    Write-Host "Node.js $(& node --version) je připravený."

    Write-Step "Prohlížeč"
    $browser = & node --input-type=module -e "import { pathToFileURL } from 'node:url'; const m = await import(pathToFileURL(process.argv[1])); console.log(m.findBrowser() ?? '')" "$root\src\preview.ts"
    if ($browser) { Write-Host "Scény bude kontrolovat $browser." }
    else { Write-Host "Nenašel jsem Edge ani Chrome. Nainstalujte jeden z nich, nebo nastavte ATELIER_BROWSER na cestu k prohlížeči." -ForegroundColor Yellow }

    if (-not $NoClaude -and (Test-Program "claude") -and (Confirm-Step "Zapojit modul do Claude Code?")) {
        Write-Step "Claude Code"
        # claude píše i běžné zprávy na stderr, to nesmí instalaci zastavit
        $ErrorActionPreference = "Continue"
        claude mcp add atelier3d --scope user -- node "$root\src\server.ts"
        $ErrorActionPreference = "Stop"
        $skill = "$env:USERPROFILE\.claude\skills\atelier-3d"
        if (Test-Path $skill) { Write-Host "Dovednost atelier-3d už je zapojená." }
        else {
            New-Item -ItemType Directory -Force (Split-Path -Parent $skill) | Out-Null
            New-Item -ItemType Junction -Path $skill -Target "$root\skills\atelier-3d" | Out-Null
            Write-Host "Dovednost atelier-3d je zapojená. Projeví se v nové relaci."
        }
    }

    Write-Step "Hotovo"
    Write-Host "Vyzkoušejte ukázkovou scénu, stačí přetáhnout složku sablony\threejs na Otevrit.cmd, nebo:" -ForegroundColor Green
    Write-Host "  node `"$root\src\open.ts`" `"$root\sablony\threejs`""
    Write-Host "Zapojení do Golema popisuje docs\04-mcp-integrace.md."
} catch {
    Write-Host "`nInstalace se nepovedla: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
