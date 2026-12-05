# run-opencode.ps1
# Starts OpenCode against the api.openapis.online gateway.
# The variables below only live for this process and the OpenCode process it starts.

[CmdletBinding()]
param(
    # Run a private server so the variables above are guaranteed to apply,
    # even if the OpenCode background service is already running.
    [switch] $Standalone,

    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]] $Arguments
)

$ErrorActionPreference = 'Stop'

$env:ANTHROPIC_BASE_URL = 'https://api.openapis.online/anthropic'
$env:ANTHROPIC_API_KEY  = 'admin'
$env:OPENAI_BASE_URL    = 'https://api.openapis.online/openai'
$env:OPENAI_API_KEY     = 'admin'

function Resolve-OpenCode {
    $cmd = Get-Command opencode -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { return $cmd.Source }

    $candidates = @(
        "$env:LOCALAPPDATA\Programs\opencode\opencode.exe"
        "$env:APPDATA\npm\opencode.cmd"
        "$env:USERPROFILE\AppData\Local\Microsoft\WinGet\Links\opencode.exe"
        "$env:ProgramFiles\opencode\opencode.exe"
    )

    foreach ($path in $candidates) {
        if (Test-Path -LiteralPath $path) { return $path }
    }

    # CLI bundled with the OpenCode desktop app (versioned folder).
    $desktopCli = Get-ChildItem -Path "$env:APPDATA\ai.opencode.desktop\cli" -Filter 'opencode-cli.exe' -Recurse -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if ($desktopCli) { return $desktopCli.FullName }

    return $null
}

$exe = Resolve-OpenCode
if (-not $exe) {
    Write-Host 'opencode was not found. Install the CLI or add it to PATH, then run this script again.' -ForegroundColor Red
    exit 1
}

Write-Host 'OpenCode launcher' -ForegroundColor Cyan
Write-Host "  ANTHROPIC_BASE_URL = $env:ANTHROPIC_BASE_URL"
Write-Host "  OPENAI_BASE_URL    = $env:OPENAI_BASE_URL"
Write-Host "  Executable         = $exe"
Write-Host "  Standalone         = $($Standalone.IsPresent)"
Write-Host ''

$cliArgs = @()
if ($Standalone) { $cliArgs += '--standalone' }
$cliArgs += $Arguments

& $exe @cliArgs
exit $LASTEXITCODE
