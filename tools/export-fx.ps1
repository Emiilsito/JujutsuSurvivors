Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile("C:\Users\labora2\Pruebas2\gojo-sheet.png")
$dir = "C:\Users\labora2\Pruebas2\tools\strips"
$regions = @{
  blue        = @(263,782,29,29)
  purpleBurst = @(252,868,62,62)
  purpleDome  = @(318,960,70,50)
  redBlue     = @(191,958,54,38)
  portrait    = @(6,8,104,95)
  idle        = @(0,224,180,38)
  walk        = @(0,264,180,46)
  attack      = @(0,644,160,38)
}
foreach ($k in $regions.Keys) {
  $r = $regions[$k]
  $rect = New-Object System.Drawing.Rectangle $r[0], $r[1], $r[2], $r[3]
  $crop = $src.Clone($rect, $src.PixelFormat)
  $scale = 6
  $big = New-Object System.Drawing.Bitmap ($r[2]*$scale), ($r[3]*$scale)
  $g = [System.Drawing.Graphics]::FromImage($big)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.DrawImage($crop, 0, 0, ($r[2]*$scale), ($r[3]*$scale))
  $g.Dispose()
  $big.Save("$dir\fx_$k.png", [System.Drawing.Imaging.ImageFormat]::Png)
  $crop.Dispose(); $big.Dispose()
}
$src.Dispose(); Write-Output "ok"
