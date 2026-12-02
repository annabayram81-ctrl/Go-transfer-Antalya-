$probePath = Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..\..')) '.codex-bin\sdk-probe.txt'
$paths = @(
    (Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..\..')) '.codex-bin\android-sdk'),
    'C:\Users\VALENTINA\AppData\Local\Android\Sdk',
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
)

$result = foreach ($path in $paths) {
    "$path=$([bool](Test-Path -LiteralPath $path -PathType Container))"
}

$result | Set-Content -LiteralPath $probePath -Encoding UTF8
