Add-Type -AssemblyName System.Drawing

function New-MisbahaIcon {
  param(
    [int]$Size,
    [string]$OutputPath,
    [bool]$Maskable = $false,
    [bool]$Badge = $false
  )

  $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  $bounds = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $night = [System.Drawing.ColorTranslator]::FromHtml('#13272c')
  $deep = [System.Drawing.ColorTranslator]::FromHtml('#071114')
  $gold = [System.Drawing.ColorTranslator]::FromHtml('#d9ad59')
  $cream = [System.Drawing.ColorTranslator]::FromHtml('#f5ead3')
  $sage = [System.Drawing.ColorTranslator]::FromHtml('#73a792')
  $background = New-Object System.Drawing.Drawing2D.LinearGradientBrush($bounds, $night, $deep, 55)
  $graphics.FillRectangle($background, $bounds)

  $scale = $Size / 512.0
  $safe = if ($Maskable) { 0.78 } else { 0.9 }
  $cx = $Size / 2
  $cy = $Size / 2
  $radius = 168 * $scale * $safe
  $beadRadius = 17 * $scale * $safe
  $goldBrush = New-Object System.Drawing.SolidBrush($gold)
  $sageBrush = New-Object System.Drawing.SolidBrush($sage)
  $creamBrush = New-Object System.Drawing.SolidBrush($cream)

  $beadCount = if ($Badge) { 12 } else { 18 }
  for ($index = 0; $index -lt $beadCount; $index++) {
    $angle = (-225 + ($index * (270 / ($beadCount - 1)))) * [Math]::PI / 180
    $x = $cx + [Math]::Cos($angle) * $radius - $beadRadius
    $y = $cy + [Math]::Sin($angle) * $radius - $beadRadius
    $diameter = 2 * $beadRadius
    $brush = if ($index % 6 -eq 0) { $sageBrush } else { $goldBrush }
    $graphics.FillEllipse($brush, [float]$x, [float]$y, [float]$diameter, [float]$diameter)
  }

  $centerRadius = 58 * $scale * $safe
  $graphics.FillEllipse($creamBrush, [float]($cx - $centerRadius), [float]($cy - $centerRadius), [float](2 * $centerRadius), [float](2 * $centerRadius))
  $innerRadius = 43 * $scale * $safe
  $innerBrush = New-Object System.Drawing.SolidBrush($night)
  $graphics.FillEllipse($innerBrush, [float]($cx - $innerRadius), [float]($cy - $innerRadius), [float](2 * $innerRadius), [float](2 * $innerRadius))
  $dotRadius = 11 * $scale * $safe
  $graphics.FillEllipse($goldBrush, [float]($cx - $dotRadius), [float]($cy - $dotRadius), [float](2 * $dotRadius), [float](2 * $dotRadius))

  $directory = Split-Path -Parent $OutputPath
  if (-not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory | Out-Null }
  $bitmap.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $innerBrush.Dispose()
  $creamBrush.Dispose()
  $sageBrush.Dispose()
  $goldBrush.Dispose()
  $background.Dispose()
  $graphics.Dispose()
  $bitmap.Dispose()
}

$publicPath = Join-Path $PSScriptRoot '..\public'
$publicPath = [System.IO.Path]::GetFullPath($publicPath)
New-MisbahaIcon -Size 192 -OutputPath (Join-Path $publicPath 'pwa-192x192.png')
New-MisbahaIcon -Size 512 -OutputPath (Join-Path $publicPath 'pwa-512x512.png')
New-MisbahaIcon -Size 512 -OutputPath (Join-Path $publicPath 'pwa-maskable-512x512.png') -Maskable $true
New-MisbahaIcon -Size 180 -OutputPath (Join-Path $publicPath 'apple-touch-icon.png')
New-MisbahaIcon -Size 96 -OutputPath (Join-Path $publicPath 'badge-96x96.png') -Badge $true
