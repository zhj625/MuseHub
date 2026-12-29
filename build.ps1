$ErrorActionPreference='Stop'
if($PSScriptRoot -and (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'src\Host.cs'))){ Set-Location -LiteralPath $PSScriptRoot }
$here=(Get-Location).Path
foreach($dir in 'app','build'){if(!(Test-Path $dir)){New-Item -ItemType Directory $dir|Out-Null}}
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
if(!(Test-Path build\sdk.zip)){
  Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile build\sdk.zip
}
if((Get-FileHash build\sdk.zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'){throw 'Unexpected SDK file'}
if(!(Test-Path build\sdk\lib\net462\Microsoft.Web.WebView2.Core.dll)){Expand-Archive build\sdk.zip -DestinationPath build\sdk}
Copy-Item build\sdk\lib\net462\Microsoft.Web.WebView2.Core.dll,build\sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll,build\sdk\runtimes\win-x64\native\WebView2Loader.dll,build\sdk\LICENSE.txt,build\sdk\NOTICE.txt app -Force
$flags=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/out:app\MuseHub.exe','/r:System.Web.Extensions.dll','/r:System.Security.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:app\Microsoft.Web.WebView2.Core.dll','/r:app\Microsoft.Web.WebView2.WinForms.dll')
$flags+=@('/r:System.Net.Http.dll','/r:System.IO.Compression.dll','/r:System.Xml.Linq.dll')
$sp="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\WPF\System.Speech.dll"
if(Test-Path $sp){$flags+="/r:$sp";$flags+='/define:SPEECH'}
Get-ChildItem src,tests -File | Where-Object {$_.Extension -in '.js','.html','.css'} |ForEach-Object {$flags+="/resource:$($_.FullName),$($_.Name)"}
& ([ScriptBlock]::Create((Get-Content src\icon.ps1 -Encoding UTF8 -Raw)))
$flags+='/resource:build\MuseHub.png,MuseHub.png'
$flags+='/win32icon:build\app.ico'
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @flags 'src\*.cs'
if($LASTEXITCODE -ne 0){throw 'Build failed'}
'Compiled MuseHub x64'
