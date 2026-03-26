param(
    [string]$PythonCommand = "python",
    [string]$NodeCommand = "node",
    [string]$NpmCommand = "npm"
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Fail-And-Exit {
    param([string]$Message)
    Write-Host ""
    Write-Host "ERROR: $Message" -ForegroundColor Red
    exit 1
}

function Require-Command {
    param(
        [string]$CommandName,
        [string]$FriendlyName
    )

    $command = Get-Command $CommandName -ErrorAction SilentlyContinue
    if (-not $command) {
        Fail-And-Exit "$FriendlyName is not installed or is not available on PATH."
    }
}

function Run-Step {
    param(
        [string]$FilePath,
        [string[]]$ArgumentList,
        [string]$WorkingDirectory,
        [string]$FailureMessage
    )

    & $FilePath @ArgumentList
    if ($LASTEXITCODE -ne 0) {
        Fail-And-Exit $FailureMessage
    }
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$frontendDir = Join-Path $repoRoot "frontend"
$venvDir = Join-Path $repoRoot "venv"
$venvPython = Join-Path $venvDir "Scripts\python.exe"
$envFile = Join-Path $repoRoot ".env"
$envExampleFile = Join-Path $repoRoot ".env.example"
$requirementsFile = Join-Path $repoRoot "requirements.txt"
$frontendPackageJson = Join-Path $frontendDir "package.json"

Write-Step "Checking prerequisites"
Require-Command -CommandName $PythonCommand -FriendlyName "Python"
Require-Command -CommandName $NodeCommand -FriendlyName "Node.js"
Require-Command -CommandName $NpmCommand -FriendlyName "npm"

if (-not (Test-Path $requirementsFile)) {
    Fail-And-Exit "Could not find requirements.txt in the repository root."
}

if (-not (Test-Path $frontendPackageJson)) {
    Fail-And-Exit "Could not find frontend/package.json."
}

Write-Step "Checking Python version"
$pythonVersionOutput = & $PythonCommand --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Fail-And-Exit "Unable to run Python. Output: $pythonVersionOutput"
}

$pythonVersionText = $pythonVersionOutput.ToString()
if ($pythonVersionText -notmatch "Python (\d+)\.(\d+)") {
    Fail-And-Exit "Unable to detect the Python version. Output: $pythonVersionText"
}

$pythonMajor = [int]$Matches[1]
$pythonMinor = [int]$Matches[2]
if ($pythonMajor -lt 3 -or ($pythonMajor -eq 3 -and $pythonMinor -lt 11)) {
    Fail-And-Exit "Python 3.11 or newer is required. Found: $pythonVersionText"
}

Write-Step "Checking Node.js version"
$nodeVersionOutput = & $NodeCommand --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Fail-And-Exit "Unable to run Node.js. Output: $nodeVersionOutput"
}

Write-Step "Creating Python virtual environment"
if (-not (Test-Path $venvPython)) {
    Push-Location $repoRoot
    try {
        Run-Step -FilePath $PythonCommand -ArgumentList @("-m", "venv", "venv") -WorkingDirectory $repoRoot -FailureMessage "Failed to create the Python virtual environment."
    }
    finally {
        Pop-Location
    }
}

if (-not (Test-Path $venvPython)) {
    Fail-And-Exit "The virtual environment was not created successfully."
}

Write-Step "Upgrading pip, setuptools, and wheel"
Push-Location $repoRoot
try {
    Run-Step -FilePath $venvPython -ArgumentList @("-m", "pip", "install", "--upgrade", "pip", "setuptools", "wheel") -WorkingDirectory $repoRoot -FailureMessage "Failed to upgrade Python packaging tools."
}
finally {
    Pop-Location
}

Write-Step "Installing backend dependencies"
Push-Location $repoRoot
try {
    Run-Step -FilePath $venvPython -ArgumentList @("-m", "pip", "install", "-r", "requirements.txt") -WorkingDirectory $repoRoot -FailureMessage "Failed to install backend Python dependencies."
}
finally {
    Pop-Location
}

Write-Step "Installing frontend dependencies"
Push-Location $frontendDir
try {
    Run-Step -FilePath $NpmCommand -ArgumentList @("install") -WorkingDirectory $frontendDir -FailureMessage "Failed to install frontend npm dependencies."
}
finally {
    Pop-Location
}

Write-Step "Preparing .env file"
if (-not (Test-Path $envFile)) {
    if (-not (Test-Path $envExampleFile)) {
        Fail-And-Exit "Neither .env nor .env.example was found."
    }

    Copy-Item $envExampleFile $envFile
    Write-Host "Created .env from .env.example" -ForegroundColor Green
}
else {
    Write-Host ".env already exists, leaving it unchanged." -ForegroundColor Yellow
}

Write-Step "Setup complete"
Write-Host "Backend:" -ForegroundColor Green
Write-Host "  .\venv\Scripts\python.exe backend\main.py --mode server --auth-mode interactive"
Write-Host ""
Write-Host "Frontend:" -ForegroundColor Green
Write-Host "  cd frontend"
Write-Host "  npm run dev -- --host 127.0.0.1 --port 5173"
Write-Host ""
Write-Host "Open http://127.0.0.1:5173 after both are running." -ForegroundColor Green
