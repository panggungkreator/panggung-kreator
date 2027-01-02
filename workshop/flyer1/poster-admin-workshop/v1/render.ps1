$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$chrome = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) {
  throw "Chrome/Edge tidak ditemukan."
}

$tmpProfile = Join-Path $env:TEMP ("chrome-poster-4x3-" + [guid]::NewGuid().ToString("N"))
$htmlUri = "file:///" + ($dir -replace "\\", "/") + "/poster-workshop-4x3.html"
$outPng = Join-Path $dir "poster-workshop-4x3.png"
$outJpg = Join-Path $dir "poster-workshop-1600x1200.jpg"

$argsList = @(
  "--headless=new",
  "--user-data-dir=$tmpProfile",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--hide-scrollbars",
  "--force-device-scale-factor=2",
  "--window-size=1600,1200",
  "--virtual-time-budget=6000",
  "--screenshot=$outPng",
  $htmlUri
)

Start-Process -FilePath $chrome -ArgumentList $argsList -Wait -PassThru -NoNewWindow | Out-Null
Remove-Item -Recurse -Force $tmpProfile -ErrorAction SilentlyContinue

Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile($outPng)
$dst = New-Object System.Drawing.Bitmap(1600, 1200)
$g = [System.Drawing.Graphics]::FromImage($dst)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
$g.DrawImage($src, 0, 0, 1600, 1200)
$g.Dispose()

$jpgCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]95)
$dst.Save($outJpg, $jpgCodec, $encParams)
$dst.Dispose()
$src.Dispose()

Write-Output "Selesai export poster 4:3:"
Write-Output " - $outPng (3200x2400 PNG)"
Write-Output " - $outJpg (1600x1200 JPG)"
