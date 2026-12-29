# Original project mark. Draw at build time, with no private or downloaded artwork.
Add-Type -AssemblyName System.Drawing
$bitmap = [Drawing.Bitmap]::new(256,256)
$g = [Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$rect = [Drawing.Rectangle]::new(0,0,256,256)
$brush = [Drawing.Drawing2D.LinearGradientBrush]::new($rect,[Drawing.Color]::FromArgb(132,106,246),[Drawing.Color]::FromArgb(66,55,188),45)
$shape = [Drawing.Drawing2D.GraphicsPath]::new()
$shape.AddArc(0,0,116,116,180,90)
$shape.AddArc(139,0,116,116,270,90)
$shape.AddArc(139,139,116,116,0,90)
$shape.AddArc(0,139,116,116,90,90)
$shape.CloseFigure()
$g.FillPath($brush,$shape)
$pen=[Drawing.Pen]::new([Drawing.Color]::White,22)
$pen.StartCap=$pen.EndCap=[Drawing.Drawing2D.LineCap]::Round
$pen.LineJoin=[Drawing.Drawing2D.LineJoin]::Round
$g.DrawLines($pen,[Drawing.Point[]]@(
    [Drawing.Point]::new(56,179),[Drawing.Point]::new(56,76),
    [Drawing.Point]::new(128,142),[Drawing.Point]::new(200,76),
    [Drawing.Point]::new(200,179)))
$mint = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(125,246,220))
$g.FillEllipse($mint,111,166,34,34)
$g.Dispose(); $brush.Dispose(); $shape.Dispose(); $pen.Dispose(); $mint.Dispose()
$bitmap.Save((Join-Path $here 'build\MuseHub.png'),[Drawing.Imaging.ImageFormat]::Png)
$icons = @(16,24,32,48,64,128,256)
$writer = [IO.BinaryWriter]::new([IO.File]::Create((Join-Path $here 'build\app.ico')))
$frames = [Collections.Generic.List[byte[]]]::new()
try {
    $writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]$icons.Count)
    $offset = 6 + 16 * $icons.Count
    foreach($size in $icons) {
        $scaled=[Drawing.Bitmap]::new($bitmap,$size,$size)
        $stream=[IO.MemoryStream]::new()
        $scaled.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
        $frame=$stream.ToArray(); $frames.Add($frame)
        $stream.Dispose();$scaled.Dispose()
        $writer.Write([byte]($size % 256)); $writer.Write([byte]($size % 256))
        $writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]32)
        $writer.Write([int]$frame.Length); $writer.Write([int]$offset)
        $offset += $frame.Length
    }
    foreach($frame in $frames){$writer.Write($frame)}
} finally { $writer.Dispose(); $bitmap.Dispose() }
