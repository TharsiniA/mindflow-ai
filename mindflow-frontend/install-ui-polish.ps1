$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$htmlPath = Join-Path $root 'index.html'
$cssPath = Join-Path $root 'src/index.css'
if (!(Test-Path $htmlPath) -or !(Test-Path $cssPath)) {
    throw 'Extract into mindflow-frontend before running this script.'
}
$html = [IO.File]::ReadAllText($htmlPath)
$css = [IO.File]::ReadAllText($cssPath)
if ($html -notmatch '<title>[^<]*</title>') {
    throw 'Expected title not found. No changes made.'
}
$html = $html -replace '<title>[^<]*</title>', '<title>MindFlow AI | Learning Workspace</title>'
$html = $html.Replace('href="/favicon.svg"', 'href="/mindflow-brand.svg"')
if (!$html.Contains('/mindflow-brand.svg')) {
    throw 'Expected favicon link not found. No changes made.'
}
if (!$css.Contains('@import "./ui-polish.css";')) {
    # CSS imports must precede ordinary rules. Append a separate import in main.tsx instead.
    $mainPath = Join-Path $root 'src/main.tsx'
    $main = [IO.File]::ReadAllText($mainPath)
    if (!$main.Contains('./ui-polish.css')) {
        $main = 'import "./ui-polish.css"' + [Environment]::NewLine + $main
        # Load after the existing index stylesheet.
        $main = $main.Replace('import "./ui-polish.css"' + [Environment]::NewLine, '')
        $main = [regex]::Replace($main, '(?m)^import ["'']\./index\.css["''];?\r?$', { param($m) $m.Value.TrimEnd("`r") + "`n" + 'import "./ui-polish.css"' })
        if (!$main.Contains('./ui-polish.css')) { throw 'Index stylesheet import not found.' }
        [IO.File]::WriteAllText($mainPath, $main, [Text.UTF8Encoding]::new($false))
    }
}
[IO.File]::WriteAllText($htmlPath, $html, [Text.UTF8Encoding]::new($false))
Write-Host 'UI polish installed. Existing routes unchanged.'
