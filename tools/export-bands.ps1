# Recorta cada banda detectada (bands.json) a un PNG para inspección visual.
Add-Type -AssemblyName System.Drawing
$json = Get-Content "C:\Users\labora2\Pruebas2\tools\bands.json" -Raw | ConvertFrom-Json
$src = [System.Drawing.Bitmap]::FromFile("C:\Users\labora2\Pruebas2\gojo-sheet.png")
$dir = "C:\Users\labora2\Pruebas2\tools\strips"
New-Item -ItemType Directory -Force $dir | Out-Null
foreach ($b in $json.bands) {
  $y0 = [int]$b.y0; $h = [int]$b.h
  if ($h -lt 14) { continue }   # saltar etiquetas finas
  $pad = 3
  $yy = [Math]::Max(0, $y0 - $pad); $hh = [Math]::Min($json.H - $yy, $h + $pad*2)
  $rect = New-Object System.Drawing.Rectangle 0, $yy, $json.W, $hh
  $crop = $src.Clone($rect, $src.PixelFormat)
  # escalar x4 para verlo mejor
  $big = New-Object System.Drawing.Bitmap ($json.W*4), ($hh*4)
  $g = [System.Drawing.Graphics]::FromImage($big)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.DrawImage($crop, 0, 0, ($json.W*4), ($hh*4))
  $g.Dispose()
  $big.Save("$dir\band$($b.band).png", [System.Drawing.Imaging.ImageFormat]::Png)
  $crop.Dispose(); $big.Dispose()
}
$src.Dispose()
Write-Output "ok"
