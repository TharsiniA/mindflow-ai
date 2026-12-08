$ErrorActionPreference = 'Stop'
$path = Join-Path $PSScriptRoot 'src/pages/mindmaps/mindmap-editor.tsx'
$source = Get-Content -LiteralPath $path -Raw
if ($source.Contains('import NodeLearningPanel')) {
    Write-Host 'Node learning already integrated.'
    exit
}
$anchor = [regex]'\{\s*edge\s*&&\s*\('
$match = $anchor.Match($source)
if (-not $match.Success) {
    $anchor = [regex]'\{\s*edge\s*&&\s*<section'
    $match = $anchor.Match($source)
}
if (-not $match.Success) { throw 'Editor integration point not found. No editor changes made.' }
$panel = @'
{node && (
  <NodeLearningPanel
    key={`${id}:${node.id}:${dirty}`}
    mindMapId={Number(id)}
    nodeId={node.data.dbId}
    label={node.data.label}
    dirty={dirty}
  />
)}
'@
$source = $source.Insert($match.Index, $panel + "`n")
$source = "import NodeLearningPanel from './node-learning-panel'`n" + $source
[System.IO.File]::WriteAllText($path, $source, (New-Object System.Text.UTF8Encoding($false)))
Write-Host 'Node learning integrated. Existing editor preserved.'
