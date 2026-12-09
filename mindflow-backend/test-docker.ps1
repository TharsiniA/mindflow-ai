$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Assert-NativeSuccess {
    if ($LASTEXITCODE -ne 0) { throw 'Docker command failed.' }
}

foreach ($name in @('JWT_SECRET', 'GROQ_API_KEY')) {
    $value = [Environment]::GetEnvironmentVariable($name, 'User')
    if (-not $value) { throw "Missing user environment variable: $name" }
    [Environment]::SetEnvironmentVariable($name, $value, 'Process')
}
# Stable disposable database password, persisted in a local ignored file.
$passwordFile = Join-Path $PSScriptRoot '.env.docker-local'
if (-not (Test-Path $passwordFile)) {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $password = [Convert]::ToBase64String($bytes)
    [IO.File]::WriteAllText($passwordFile, "DOCKER_DB_PASSWORD=$password`n")
}
$env:DOCKER_DB_PASSWORD = ([IO.File]::ReadAllText($passwordFile).Trim() -replace '^DOCKER_DB_PASSWORD=', '')

docker compose up -d --build
Assert-NativeSuccess
$base = 'http://localhost:8081'
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
    try {
        $health = Invoke-RestMethod "$base/actuator/health" -TimeoutSec 3
        if ($health.status -eq 'UP') { $ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 2
}
if (-not $ready) { docker compose logs --tail=100 backend; throw 'Backend health check failed.' }
Write-Host 'PASS: Production backend health UP'

function Get-HttpStatus($path) {
    $status = curl.exe -s -o NUL -w '%{http_code}' "$base$path"
    if ($LASTEXITCODE -ne 0) { throw "HTTP request failed: $path" }
    return [int]$status
}
if ((Get-HttpStatus '/api/mindmaps') -ne 401) { throw 'Protected endpoint test failed.' }
Write-Host 'PASS: Protected endpoint returns 401'
foreach ($path in @('/v3/api-docs', '/swagger-ui/index.html')) {
    if ((Get-HttpStatus $path) -ne 404) { throw "Expected disabled documentation endpoint: $path" }
    Write-Host "PASS: Disabled $path"
}
$versions = docker compose exec -T db psql -U mindflow -d mindflow_docker -At -c "SELECT version FROM flyway_schema_history WHERE success AND version IN ('1','2') ORDER BY version;"
Assert-NativeSuccess
if (($versions -join ',') -ne '1,2') { throw 'Expected successful V1 and V2 migrations.' }
Write-Host 'PASS: Flyway V1 and V2'
Write-Host 'ALL DOCKER SMOKE CHECKS PASSED'
