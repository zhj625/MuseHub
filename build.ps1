[CmdletBinding()]
param(
  [switch]$Offline,
  [switch]$FetchSdk
)
$ErrorActionPreference='Stop'
if($Offline -and $FetchSdk){throw 'Choose either -Offline or -FetchSdk. Default is offline.'}
if(!$PSScriptRoot -or !(Test-Path -LiteralPath (Join-Path $PSScriptRoot 'src\Host.cs'))){throw 'Run this script from a MuseHub source directory.'}
Set-Location -LiteralPath $PSScriptRoot
$here=$PSScriptRoot
foreach($dir in 'app','build'){
  if(!(Test-Path -LiteralPath $dir)){New-Item -ItemType Directory -Path $dir|Out-Null}
  if((Get-Item -LiteralPath $dir).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Refusing linked directory: $dir"}
}
$dependencies=@('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','LICENSE.txt','NOTICE.txt')
$missing=@($dependencies|Where-Object{!(Test-Path -LiteralPath (Join-Path 'app' $_) -PathType Leaf)})
if($FetchSdk -or $missing.Count){
  if(!(Test-Path -LiteralPath 'build\sdk.zip' -PathType Leaf)){
    if(!$FetchSdk){throw ('Offline build needs existing app dependencies or cached build\sdk.zip. Missing: '+($missing -join ', ')+'. Use -FetchSdk only when network download is deliberately approved.')}
    [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile 'build\sdk.zip'
  }
  if((Get-Item -LiteralPath 'build\sdk.zip').Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Refusing linked SDK archive'}
  if((Get-FileHash -LiteralPath 'build\sdk.zip' -Algorithm SHA256).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'){throw 'Unexpected SDK file'}
  $sdk=Join-Path 'build' ('sdk-verified-'+[Guid]::NewGuid().ToString('N'))
  try{
    Expand-Archive -LiteralPath 'build\sdk.zip' -DestinationPath $sdk
    $paths=@('lib\net462\Microsoft.Web.WebView2.Core.dll','lib\net462\Microsoft.Web.WebView2.WinForms.dll','runtimes\win-x64\native\WebView2Loader.dll','LICENSE.txt','NOTICE.txt')
    foreach($path in $paths){
      $source=Join-Path $sdk $path
      $target=Join-Path 'app' (Split-Path -Leaf $path)
      if((Test-Path -LiteralPath $target) -and ((Get-Item -LiteralPath $target).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Refusing linked dependency: $target"}
      Copy-Item -LiteralPath $source -Destination $target -Force
    }
  }finally{
    if(Test-Path -LiteralPath $sdk){Remove-Item -LiteralPath $sdk -Recurse -Force}
  }
}
foreach($name in $dependencies){
  $item=Get-Item -LiteralPath (Join-Path 'app' $name)
  if($item.PSIsContainer -or !$item.Length -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Invalid local dependency: $name"}
}
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if(!(Test-Path -LiteralPath $csc -PathType Leaf)){throw '64-bit .NET Framework C# compiler missing. Install the required Windows framework separately.'}
$exe='app\MuseHub.exe'
if((Test-Path -LiteralPath $exe) -and ((Get-Item -LiteralPath $exe).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Refusing linked application executable'}
$staged=Join-Path 'build' ('MuseHub-'+[Guid]::NewGuid().ToString('N')+'.exe')
$flags=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',("/out:"+$staged),'/r:System.Web.Extensions.dll','/r:System.Security.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:app\Microsoft.Web.WebView2.Core.dll','/r:app\Microsoft.Web.WebView2.WinForms.dll')
$flags+=@('/r:System.Net.Http.dll','/r:System.IO.Compression.dll','/r:System.Xml.Linq.dll')
$sp="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\WPF\System.Speech.dll"
if(Test-Path -LiteralPath $sp){$flags+="/r:$sp";$flags+='/define:SPEECH'}
Get-ChildItem src,tests -File | Where-Object {$_.Extension -in '.js','.html','.css'} | ForEach-Object {$flags+="/resource:$($_.FullName),$($_.Name)"}
& ([ScriptBlock]::Create((Get-Content src\icon.ps1 -Encoding UTF8 -Raw)))
$flags+='/resource:build\MuseHub.png,MuseHub.png'
$flags+='/win32icon:build\app.ico'
try{
  & $csc @flags 'src\*.cs'
  if($LASTEXITCODE -ne 0){throw 'Build failed; the existing application executable was retained.'}
  if(Test-Path -LiteralPath $exe){
    $backup=Join-Path 'build' ('MuseHub-previous-'+[Guid]::NewGuid().ToString('N')+'.exe')
    [IO.File]::Replace((Join-Path $PSScriptRoot $staged),(Join-Path $PSScriptRoot $exe),(Join-Path $PSScriptRoot $backup))
    Write-Output "Previous executable retained at $backup"
  }else{
    [IO.File]::Move((Join-Path $PSScriptRoot $staged),(Join-Path $PSScriptRoot $exe))
  }
}finally{
  if(Test-Path -LiteralPath $staged){Remove-Item -LiteralPath $staged -Force}
}
'Compiled MuseHub 3.4.12 x64 (independent project artwork)'
