$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$OutDir = Join-Path $ProjectRoot 'dist\CustomBrowser-win32-x64'
$TargetExe = Join-Path $OutDir 'CustomBrowser.exe'

$LocalElectronDist = Join-Path $ProjectRoot 'node_modules\electron\dist'
$ElectronDist = $null

if (Test-Path (Join-Path $LocalElectronDist 'electron.exe')) {
    $ElectronDist = $LocalElectronDist
} else {
    $GlobalNpmRoot = (& npm root -g 2>$null).Trim()
    if ($GlobalNpmRoot) {
        $GlobalElectronDist = Join-Path $GlobalNpmRoot 'electron\dist'
        if (Test-Path (Join-Path $GlobalElectronDist 'electron.exe')) {
            $ElectronDist = $GlobalElectronDist
        }
    }
}

if (-not $ElectronDist) {
    throw 'Electron distribution not found. Install electron globally or locally first.'
}

Write-Host "Using Electron runtime from: $ElectronDist"

$ExeLocked = $false
if (Test-Path $TargetExe) {
    try {
        $stream = [IO.File]::OpenWrite($TargetExe)
        $stream.Close()
    } catch {
        $ExeLocked = $true
    }
}

if (-not $ExeLocked) {
    if (Test-Path $OutDir) {
        Remove-Item -Recurse -Force $OutDir
    }
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
    Copy-Item -Path (Join-Path $ElectronDist '*') -Destination $OutDir -Recurse -Force

    $DefaultAsar = Join-Path $OutDir 'resources\default_app.asar'
    if (Test-Path $DefaultAsar) {
        Remove-Item -Force $DefaultAsar
    }

    Move-Item -Path (Join-Path $OutDir 'electron.exe') -Destination $TargetExe -Force
} else {
    Write-Host 'CustomBrowser.exe is currently open; updating resources\app in place (restart CustomBrowser.exe to apply).'
}

$AppDest = Join-Path $OutDir 'resources\app'
if (Test-Path $AppDest) {
    Remove-Item -Recurse -Force $AppDest
}
New-Item -ItemType Directory -Path $AppDest -Force | Out-Null

foreach ($item in @('package.json', 'main.js', 'preload.js', 'renderer', 'assets')) {
    $src = Join-Path $ProjectRoot $item
    if (Test-Path $src) {
        Copy-Item -Path $src -Destination (Join-Path $AppDest $item) -Recurse -Force
    }
}

$NodeModulesSrc = Join-Path $ProjectRoot 'node_modules'
if (Test-Path $NodeModulesSrc) {
    $NodeModulesDest = Join-Path $AppDest 'node_modules'
    New-Item -ItemType Directory -Path $NodeModulesDest -Force | Out-Null
    Get-ChildItem $NodeModulesSrc -Force | Where-Object { $_.Name -ne 'electron' -and $_.Name -ne '.bin' } | ForEach-Object {
        Copy-Item -Path $_.FullName -Destination (Join-Path $NodeModulesDest $_.Name) -Recurse -Force
    }
}

Write-Host "Updated executable package at: $TargetExe"
