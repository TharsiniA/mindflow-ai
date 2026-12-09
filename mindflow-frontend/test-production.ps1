$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    & npx.cmd playwright test --config=playwright.production.config.ts
    $code = $LASTEXITCODE
    Write-Host "Report: playwright-report/production/index.html"
    if ($code -ne 0) { throw "Production tests failed (exit $code). Review report." }
    Write-Host 'ALL PRODUCTION TESTS PASSED'
} finally {
    Pop-Location
}
