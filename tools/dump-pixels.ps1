# Vuelca los pixeles crudos del JPEG a un .bin: cabecera "W H STRIDE\n" + bytes BGR (con padding de stride)
Add-Type -AssemblyName System.Drawing
$src = "C:\Users\labora2\Pruebas2\gojo-sheet.png"
$bmp = [System.Drawing.Bitmap]::FromFile($src)
$w = $bmp.Width; $h = $bmp.Height
$rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
$data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$stride = $data.Stride
$bytes = New-Object byte[] ($stride * $h)
[System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
$bmp.UnlockBits($data)
$bmp.Dispose()

$header = [System.Text.Encoding]::ASCII.GetBytes("$w $h $stride`n")
$out = New-Object byte[] ($header.Length + $bytes.Length)
[System.Array]::Copy($header, 0, $out, 0, $header.Length)
[System.Array]::Copy($bytes, 0, $out, $header.Length, $bytes.Length)
[System.IO.File]::WriteAllBytes("C:\Users\labora2\Pruebas2\tools\gojo.bin", $out)
Write-Output "dumped $w x $h stride=$stride bytes=$($out.Length)"
