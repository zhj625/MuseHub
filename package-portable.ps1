[CmdletBinding()]
param(
  [ValidateSet('NewUser','Upgrade')][string]$Mode='NewUser'
)
$ErrorActionPreference='Stop'
if(!$PSScriptRoot -or !(Test-Path -LiteralPath (Join-Path $PSScriptRoot 'src\Host.cs'))){throw 'Run from the MuseHub source directory.'}
Set-Location -LiteralPath $PSScriptRoot
$app=Get-Item -LiteralPath 'app'
if(!$app.PSIsContainer -or ($app.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Invalid app directory'}
$allow=@('MuseHub.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','LICENSE.txt','NOTICE.txt')
foreach($name in $allow){
  $item=Get-Item -LiteralPath (Join-Path 'app' $name)
  if($item.PSIsContainer -or !$item.Length -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Invalid application file: $name"}
}
$version=[Diagnostics.FileVersionInfo]::GetVersionInfo((Join-Path $PSScriptRoot 'app\MuseHub.exe')).FileVersion
if($version -ne '4.1.3.0'){throw "Expected a newly compiled 4.1.3 application; found $version"}
# Inspect only embedded resources; never execute the application.
$assembly=[Reflection.Assembly]::ReflectionOnlyLoadFrom((Join-Path $PSScriptRoot 'app\MuseHub.exe'))
$resources=@($assembly.GetManifestResourceNames())
if(!$resources.Contains('Muse.webp') -or $resources.Contains('MuseHub.png')){throw 'Public executable original artwork verification failed'}
$stream=$assembly.GetManifestResourceStream('Muse.webp')
$sha=[Security.Cryptography.SHA256]::Create()
try{
  $embeddedHash=[BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','')
  if($embeddedHash -ne '71F754FAB60BECC6B7F30CD07620304717E72F3C2D6196D5058138F30BB32AD3' -or (Get-FileHash -LiteralPath 'assets\Muse.webp' -Algorithm SHA256).Hash -ne $embeddedHash){throw 'Executable artwork differs from the approved source artwork'}
}finally{$stream.Dispose();$sha.Dispose()}
foreach($directory in 'build','build\packages'){
  if(!(Test-Path -LiteralPath $directory)){New-Item -ItemType Directory -Path $directory|Out-Null}
  $item=Get-Item -LiteralPath $directory
  if(!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Refusing linked output directory: $directory"}
}
if((Get-FileHash -LiteralPath 'assets\Muse.ico' -Algorithm SHA256).Hash -ne 'D9A8E93F462F2896922FF1632A32C382AC0E4C35E4847894A185AE42C23C299D' -or (Get-FileHash -LiteralPath 'build\app.ico' -Algorithm SHA256).Hash -ne 'D9A8E93F462F2896922FF1632A32C382AC0E4C35E4847894A185AE42C23C299D'){throw 'Original Windows icon differs from approved source'}
$stem='MuseHub-4.1.3-'+$Mode+'-win-x64'
$dest=Join-Path 'build\packages' ($stem+'.zip')
$hashDest=$dest+'.sha256'
if((Test-Path -LiteralPath $dest) -or (Test-Path -LiteralPath $hashDest)){throw 'Output already exists; preserve it or move it manually before packaging again.'}
$id=[Guid]::NewGuid().ToString('N')
$stage=Join-Path 'build\packages' ('.stage-'+$id)
$tmpZip=Join-Path 'build\packages' ('.tmp-'+$id+'.zip')
$tmpHash=Join-Path 'build\packages' ('.tmp-'+$id+'.sha256')
$expected=@($allow|ForEach-Object{'app/'+$_})+@('LICENSE','ASSET-NOTICE.md','README.txt','SHA256SUMS.txt')
try{
  New-Item -ItemType Directory -Path (Join-Path $stage 'app')|Out-Null
  foreach($name in $allow){
    $src=Join-Path 'app' $name
    $out=Join-Path (Join-Path $stage 'app') $name
    Copy-Item -LiteralPath $src -Destination $out
    if((Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash){throw "Copy verification failed: $name"}
  }
  $license=Get-Item -LiteralPath 'LICENSE'
  if($license.PSIsContainer -or ($license.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Invalid root MIT license'}
  Copy-Item -LiteralPath 'LICENSE' -Destination (Join-Path $stage 'LICENSE')
  $assetNotice=Get-Item -LiteralPath 'ASSET-NOTICE.md'
  if($assetNotice.PSIsContainer -or ($assetNotice.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Invalid artwork rights notice'}
  Copy-Item -LiteralPath 'ASSET-NOTICE.md' -Destination (Join-Path $stage 'ASSET-NOTICE.md')
  if($Mode -eq 'NewUser'){
    $expected+=@('Start-MuseHub.cmd')
    @'
@echo off
setlocal
cd /d "%~dp0"
for %%F in (MuseHub.exe Microsoft.Web.WebView2.Core.dll Microsoft.Web.WebView2.WinForms.dll WebView2Loader.dll) do (
  if not exist "app\%%F" (
    echo Required application file missing: %%F
    echo Extract the complete package to a new folder.
    pause
    exit /b 1
  )
)
start "" "%~dp0app\MuseHub.exe"
'@ | Set-Content -LiteralPath (Join-Path $stage 'Start-MuseHub.cmd') -Encoding ASCII
    $guide=@'
MuseHub 4.1.3 - New User package
Independent third-party project; source code is MIT. See LICENSE.
Artwork is separately addressed in ASSET-NOTICE.md; no additional rights are granted.
WebView2 SDK license/notice are included in the app directory.
Extract into a NEW empty writable directory, then run Start-MuseHub.cmd.
Never extract this package over an existing MuseHub installation.
A normal launch opens the official private-chat workspace. Add and select
an authorized Muse account to open its live official website, without
attaching ordinary private conversations. No existing accounts, chat
history, credentials or profile folders are included.
A new local data directory is created when the application starts.
The separate offline fixture test is a developer-only source workflow.
Requires Windows x64, .NET Framework 4.8 and Microsoft Edge WebView2 Runtime.
If the runtime is missing, obtain Evergreen Runtime from Microsoft:
https://developer.microsoft.com/microsoft-edge/webview2/
Nothing is installed or downloaded automatically by this package.
SHA256SUMS.txt lists hashes of the included files (except itself).
'@
  }else{
    $guide=@'
MuseHub 4.1.3 - Application-only upgrade package
Independent third-party project; source code is MIT. See LICENSE.
Artwork is separately addressed in ASSET-NOTICE.md; no additional rights are granted.
WebView2 SDK license/notice are included in the app directory.
This is NOT a standalone new-user package; there is no launcher.
1. Extract into a NEW empty directory. Verify SHA256SUMS.txt.
2. Close your existing MuseHub normally and wait for all tasks to finish.
3. Back up the existing app directory separately and retain that copy.
4. Copy the six files under this package's app directory over the six
   corresponding files under the existing MuseHub app directory.
   Do NOT copy, move, overwrite or remove its data directory or shortcut.
5. Launch via the original shortcut after the replacement succeeds.
   Check the 4.1.3 title, existing account list and local chat history.
Portable workflow exchange defaults to structure only. Review any selected
role text and explicitly map existing members before applying. Local
aggregate diagnostics do not represent real model-generation speed.
Project context is explicitly scoped to approved recipients. Artifact
acceptance and role/workflow template changes do not send messages.
Task attempt records are retained; uncertain delivery is never
automatically resent. Review the original conversation before retrying.
If replacement fails, stop and retain the previous app copy. Do not
force-close tasks. Once restricted project context or its provenance is
saved, local state becomes version 3. Older 3.1 rejects this state to
protect recipient boundaries. Do not run an old EXE against the same
current data, remove scope metadata, or overwrite it with an old backup.
Preserve the full data and login directories; use a 3.2-compatible version
or a separately verified, semantically safe recovery. Keeping the old app
copy is not permission to downgrade current data. This state protection
does not migrate website login credentials or browser profiles.
Once an independent private conversation is durably saved, local data
uses format v4. 3.4.14 and earlier must not open that data. 4.0 also
stores local aliases and archive preferences; prior releases may not
preserve those preferences. 4.1 opens the official website directly for
ordinary private chat and retains group collaboration and local legacy
records. The app's encrypted backups do not include cloud chat history
or website login credentials. Keep a complete separate copy of newer
data and backups. Only restore a verified old-compatible pre-upgrade
backup to an independent old installation; never overwrite current data.
Requires Windows x64, .NET Framework 4.8 and WebView2 Runtime.
https://developer.microsoft.com/microsoft-edge/webview2/
Nothing is installed or downloaded automatically by this package.
SHA256SUMS.txt lists hashes of the included files (except itself).
'@
  }
  $guide|Set-Content -LiteralPath (Join-Path $stage 'README.txt') -Encoding ASCII
  $lines=foreach($relative in ($expected|Where-Object{$_ -ne 'SHA256SUMS.txt'}|Sort-Object)){
    $file=Join-Path $stage ($relative.Replace('/','\'))
    ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash+'  '+$relative)
  }
  $lines|Set-Content -LiteralPath (Join-Path $stage 'SHA256SUMS.txt') -Encoding ASCII
  Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $tmpZip
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive=[IO.Compression.ZipFile]::OpenRead((Join-Path $PSScriptRoot $tmpZip))
  try{
    $actual=@($archive.Entries|Where-Object{$_.Name}|ForEach-Object{$_.FullName.Replace('\','/')})
    if($actual.Count -ne $expected.Count -or @(Compare-Object ($expected|Sort-Object) ($actual|Sort-Object) -CaseSensitive).Count){throw 'Archive differs from its strict allowlist'}
    foreach($entry in $archive.Entries){
      if(!$entry.Name){continue}
      $source=Join-Path $stage ($entry.FullName.Replace('/','\'))
      $stream=$entry.Open()
      $sha=[Security.Cryptography.SHA256]::Create()
      try{
        $entryHash=[BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','')
        if($entryHash -ne (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash){throw "Archive verification failed: $($entry.FullName)"}
      }finally{$sha.Dispose();$stream.Dispose()}
    }
  }finally{$archive.Dispose()}
  ((Get-FileHash -LiteralPath $tmpZip -Algorithm SHA256).Hash+'  '+(Split-Path -Leaf $dest))|Set-Content -LiteralPath $tmpHash -Encoding ASCII
  [IO.File]::Move((Join-Path $PSScriptRoot $tmpZip),(Join-Path $PSScriptRoot $dest))
  [IO.File]::Move((Join-Path $PSScriptRoot $tmpHash),(Join-Path $PSScriptRoot $hashDest))
  Write-Output "$Mode package: $dest"
  Write-Output "Archive SHA-256: $hashDest"
}finally{
  foreach($path in $tmpZip,$tmpHash){if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Force}}
  if(Test-Path -LiteralPath $stage){Remove-Item -LiteralPath $stage -Recurse -Force}
}
