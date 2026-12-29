# Run from a Windows desktop session with WebView2 installed.
$ErrorActionPreference='Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $app=(Resolve-Path -LiteralPath 'app\MuseHub.exe').Path
    & .\tests\fixtures.ps1
    foreach ($mode in 'smoke','ui','recovery','isolation','batch','verify','upgrade','storage301','runtime31','product32','product33') {
        $log=Join-Path (Get-Location) "build\$mode.log"
        $p=Start-Process -FilePath $app -ArgumentList "--$mode" -PassThru
        if(!$p.WaitForExit(145000)){throw "Timeout in $mode"}
        if(!(Test-Path -LiteralPath $log)){throw "Missing log for $mode"}
        $content=Get-Content -LiteralPath $log -Raw -Encoding UTF8
        if($p.ExitCode -ne 0 -or $content -notmatch '(?m)^PASS ' -or $content -match '(?m)^FAIL '){
            throw "Failed $mode. Exit $($p.ExitCode). $content"
        }
        Write-Output "$mode OK"
    }
} finally {Pop-Location}
