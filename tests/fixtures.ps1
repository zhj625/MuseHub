Add-Type -AssemblyName System.IO.Compression
$root=Join-Path (Get-Location) 'build'
function Write-SamplePackage($ext,$part,$xml){
 $stream=[IO.File]::Open((Join-Path $root "musehub-upgrade-sample.$ext"),[IO.FileMode]::Create)
 $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
 try{$w=[IO.StreamWriter]::new($zip.CreateEntry($part).Open());$w.Write($xml);$w.Dispose()}finally{$zip.Dispose();$stream.Dispose()}
}
Write-SamplePackage docx 'word/document.xml' '<doc><p><t>SampleWord</t></p></doc>'
Write-SamplePackage xlsx 'xl/worksheets/sheet1.xml' '<worksheet><row><c r="B3"><v>584</v></c></row></worksheet>'
[IO.File]::WriteAllText((Join-Path $root 'musehub-upgrade-sample.txt'),'SampleText')
$pdf="%PDF-1.4`n"
$body="BT /F1 20 Tf 40 100 Td (SamplePDF) Tj ET`n"
$parts=@('<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 350 250] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',"<< /Length $($body.Length) >>`nstream`n$($body)endstream",'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
$idx="xref`n0 6`n0000000000 65535 f `n"
$i=1;foreach($part in $parts){$idx+=$pdf.Length.ToString('D10')+" 00000 n `n";$pdf+="$i 0 obj`n$part`nendobj`n";$i++}
[IO.File]::WriteAllText((Join-Path $root 'musehub-upgrade-sample.pdf'),$pdf+$idx+"trailer`n<< /Root 1 0 R /Size 6 >>`nstartxref`n$($pdf.Length)`n%%EOF`n",[Text.Encoding]::ASCII)
