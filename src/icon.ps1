# Keep the original artwork and all Windows icon sizes together.
$files=@{
  'assets\Muse.webp'='71F754FAB60BECC6B7F30CD07620304717E72F3C2D6196D5058138F30BB32AD3'
  'assets\Muse.ico'='D9A8E93F462F2896922FF1632A32C382AC0E4C35E4847894A185AE42C23C299D'
}
foreach($file in $files.Keys){
  if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $files[$file]){throw "Unexpected artwork: $file"}
}
Copy-Item -LiteralPath 'assets\Muse.ico' -Destination 'build\app.ico' -Force
