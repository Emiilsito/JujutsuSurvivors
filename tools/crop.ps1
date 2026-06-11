# Recorta regiones del sheet de Sukuna para inspección. Edita $jobs.
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile("C:\Users\labora2\Pruebas2\assets\sukuna-sheet.png")
$dir = "C:\Users\labora2\Pruebas2\tools\sk"; New-Item -ItemType Directory -Force $dir | Out-Null
# nombre, x, y, w, h, scale
$jobs = @(
  @('colA', 0, 395, 440, 600, 1.5),
  @('colB', 0, 995, 440, 600, 1.5),
  @('colC', 0, 1560, 440, 760, 1.4),
  @('fireRow', 0, 2028, 1620, 100, 0.55),
  @('shrine', 0, 2325, 320, 305, 1.6)
)
foreach ($j in $jobs) {
  $n=$j[0]; $x=[int]$j[1]; $y=[int]$j[2]; $w=[int]$j[3]; $h=[int]$j[4]; $s=[double]$j[5]
  $rect = New-Object System.Drawing.Rectangle $x,$y,$w,$h
  $crop = $src.Clone($rect, $src.PixelFormat)
  $bw=[int]($w*$s); $bh=[int]($h*$s)
  $big = New-Object System.Drawing.Bitmap $bw,$bh
  $g = [System.Drawing.Graphics]::FromImage($big)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.DrawImage($crop,0,0,$bw,$bh); $g.Dispose()
  $big.Save("$dir\$n.png",[System.Drawing.Imaging.ImageFormat]::Png); $crop.Dispose(); $big.Dispose()
}
$src.Dispose(); Write-Output "ok"
