$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
if ($npmCommand) {
    if (-not (Test-Path -LiteralPath 'node_modules')) { & $npmCommand.Source install }
    & $npmCommand.Source run dev
} else {
    $runtimeRoot = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies'
    $pnpmCommand = Join-Path $runtimeRoot 'bin/fallback/pnpm.cmd'
    if (-not (Test-Path -LiteralPath $pnpmCommand)) { throw 'Install Node.js with npm, then run npm install and npm run dev.' }
    $env:PATH = (Join-Path $runtimeRoot 'node/bin') + ';' + $env:PATH
    if (-not (Test-Path -LiteralPath 'node_modules')) { & $pnpmCommand install }
    & $pnpmCommand dev
}
