[CmdletBinding()]
param(
  [ValidateSet('All', 'EEL', 'ECU')]
  [string]$Target = 'All',
  [switch]$NoBrowser,
  [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$AllProjects = @(
  @{
    Id = 'EEL'
    Name = 'EEL English'
    Client = Join-Path $Root 'eel_english\client'
    Server = Join-Path $Root 'eel_english\server'
    FrontendPort = 3000
    ApiPort = 8080
    FrontendUrl = 'http://localhost:3000/#home'
    ApiHealthUrl = 'http://localhost:8080/api/ai/status'
  },
  @{
    Id = 'ECU'
    Name = 'ECU - English Club of UTT'
    Client = Join-Path $Root 'english_club_of_utt\client'
    Server = Join-Path $Root 'english_club_of_utt\server'
    FrontendPort = 3100
    ApiPort = 8081
    FrontendUrl = 'http://localhost:3100/#home'
    ApiHealthUrl = 'http://localhost:8081/api/ai/status'
  }
)

$Projects = if ($Target -eq 'All') {
  $AllProjects
} else {
  @($AllProjects | Where-Object { $_.Id -eq $Target })
}

function Write-Step([string]$Message) {
  Write-Host "`n$Message" -ForegroundColor Cyan
}

function Assert-Tool([string]$Name, [string]$InstallHint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Missing $Name. $InstallHint"
  }
}

function Test-Port([int]$Port) {
  try {
    return [bool](Test-NetConnection -ComputerName '127.0.0.1' -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue)
  } catch {
    return $false
  }
}

function Wait-ForHttp([string]$Url, [int]$TimeoutSeconds = 35) {
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    try {
      $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 3
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
        return $true
      }
    } catch {
      # The process can still be compiling or connecting to PostgreSQL.
    }
    Start-Sleep -Milliseconds 700
  }
  return $false
}

function Ensure-ClientDependencies($Project) {
  $nodeModules = Join-Path $Project.Client 'node_modules'
  if (Test-Path $nodeModules) {
    Write-Host "  [OK] $($Project.Name): node_modules ready" -ForegroundColor DarkGreen
    return
  }

  if ($SkipInstall) {
    throw "$($Project.Name): node_modules is missing and -SkipInstall was used. Run npm install in $($Project.Client)."
  }

  Write-Host "  [..] $($Project.Name): installing dependencies..." -ForegroundColor Yellow
  Push-Location $Project.Client
  try {
    & npm.cmd install
    if ($LASTEXITCODE -ne 0) {
      throw "npm install failed in $($Project.Client)."
    }
  } finally {
    Pop-Location
  }
}

function Start-Terminal([string]$Title, [string]$WorkingDirectory, [string]$Command) {
  $safeDirectory = $WorkingDirectory.Replace("'", "''")
  $safeTitle = $Title.Replace("'", "''")
  $terminalCommand = "Set-Location -LiteralPath '$safeDirectory'; `$Host.UI.RawUI.WindowTitle = '$safeTitle'; $Command"

  Start-Process -WindowStyle Normal -FilePath 'powershell.exe' -WorkingDirectory $WorkingDirectory -ArgumentList @(
    '-NoExit',
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    $terminalCommand
  ) | Out-Null
}

try {
  Write-Host '=============================================' -ForegroundColor DarkCyan
  Write-Host '  LearningEnglish - EEL + ECU quick launcher' -ForegroundColor White
  Write-Host '=============================================' -ForegroundColor DarkCyan

  Assert-Tool 'node.exe' 'Install Node.js 18+ and reopen the terminal.'
  Assert-Tool 'npm.cmd' 'Install Node.js 18+ and reopen the terminal.'
  Assert-Tool 'go.exe' 'Install Go 1.22+ and reopen the terminal.'

  foreach ($project in $Projects) {
    if (-not (Test-Path $project.Client)) {
      throw "Frontend folder not found: $($project.Client)"
    }
    if (-not (Test-Path $project.Server)) {
      throw "Backend folder not found: $($project.Server)"
    }
    Ensure-ClientDependencies $project
  }

  foreach ($project in $Projects) {
    Write-Step "[$($project.Name)]"

    if (Test-Port $project.ApiPort) {
      Write-Host "  [--] API :$($project.ApiPort) is already running" -ForegroundColor DarkYellow
    } else {
      # Keep Go's build cache inside the project. This makes the one-click
      # launcher work on machines where the default user cache is restricted.
      $goCacheDirectory = Join-Path $project.Server 'run_test\.gocache'
      New-Item -ItemType Directory -Force -Path $goCacheDirectory | Out-Null
      $safeGoCacheDirectory = $goCacheDirectory.Replace("'", "''")
      $apiCommand = "`$env:GOCACHE = '$safeGoCacheDirectory'; `$env:PORT = '$($project.ApiPort)'; `$env:PUBLIC_APP_URL = 'http://localhost:$($project.FrontendPort)'; go run ./cmd/api"
      Start-Terminal "$($project.Name) - API :$($project.ApiPort)" $project.Server $apiCommand
      Write-Host "  [OK] API terminal opened on :$($project.ApiPort)" -ForegroundColor Green
    }

    if (Test-Port $project.FrontendPort) {
      Write-Host "  [--] Web :$($project.FrontendPort) is already running" -ForegroundColor DarkYellow
    } else {
      $frontendCommand = "`$env:NEXT_PUBLIC_API_URL = 'http://localhost:$($project.ApiPort)/api'; npm.cmd run dev -- --hostname 0.0.0.0 --port $($project.FrontendPort)"
      Start-Terminal "$($project.Name) - Web :$($project.FrontendPort)" $project.Client $frontendCommand
      Write-Host "  [OK] Web terminal opened on :$($project.FrontendPort)" -ForegroundColor Green
    }
  }

  Write-Step 'Waiting for the websites'
  foreach ($project in $Projects) {
    $webReady = Wait-ForHttp "http://localhost:$($project.FrontendPort)/" 45
    if ($webReady) {
      Write-Host "  [OK] $($project.Name): http://localhost:$($project.FrontendPort)" -ForegroundColor Green
    } else {
      Write-Host "  [!!] Frontend :$($project.FrontendPort) is not ready. Check its terminal." -ForegroundColor Yellow
    }

    $apiReady = Wait-ForHttp $project.ApiHealthUrl 20
    if ($apiReady) {
      Write-Host "  [OK] API: http://localhost:$($project.ApiPort)" -ForegroundColor Green
    } else {
      Write-Host "  [!!] API :$($project.ApiPort) is not ready. Check PostgreSQL and its terminal." -ForegroundColor Yellow
    }
  }

  if (-not $NoBrowser) {
    foreach ($project in $Projects) {
      Start-Process $project.FrontendUrl | Out-Null
    }
  }

  $readyLinks = ($Projects | ForEach-Object { "$($_.Id): http://localhost:$($_.FrontendPort)" }) -join '    '
  Write-Host "`nSelected project(s) are ready. Use Ctrl+C in a child terminal to stop a process." -ForegroundColor White
  Write-Host $readyLinks -ForegroundColor Cyan
} catch {
  Write-Host "`nSTART FAILED: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
