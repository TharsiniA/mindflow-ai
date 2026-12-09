$ErrorActionPreference = 'Stop'
$file = Join-Path $PSScriptRoot 'src/main/resources/application.properties'
$content = [System.IO.File]::ReadAllText($file)
if ($content -match '(?m)^\s*spring\.flyway\.enabled\s*=') {
    if ($content -notmatch '(?m)^\s*spring\.flyway\.enabled\s*=\s*false\s*$') {
        throw 'Existing Flyway setting needs review. No changes made.'
    }
} else {
    $content = $content.TrimEnd() + "`r`n`r`n# Keep existing local schema unchanged; CI and prod override this.`r`nspring.flyway.enabled=false`r`n"
    [System.IO.File]::WriteAllText($file, $content, [System.Text.UTF8Encoding]::new($false))
}
Write-Host 'Local Flyway disabled. Existing database untouched.'
