# Cuts the head out of MakeHuman community skins (CC0) and writes public/skins/<name>.jpg. Nothing but the head patch is kept.
# powershell -File tools/skins.ps1 <folder with skins01.zip and skins02.zip, at any depth>
param([Parameter(Mandatory)][string]$From)
Add-Type -AssemblyName System.IO.Compression.FileSystem, System.Drawing
$to = Join-Path (Split-Path $PSScriptRoot) 'public\skins'; New-Item -ItemType Directory -Force $to | Out-Null
$U0 = .636; $U1 = .999; $V0 = .145; $V1 = .823 # the same patch as in heads.mjs
$pick = @{
  callharvey3d_midtoned_female = 'midtone'; mindfront_skin_male_african_middleage = 'dark'; cutoff3d_indian_female_skin = 'brown'
  jartur69_middleage_slavic_male_with_genitals_and_beard = 'stubble'; onlytheghosts_middle_aged_eurasian_female = 'mature'; toigo_light_skin_male_freckles = 'fair'
  toigo_light_skin_female_ginger = 'freckled'; onlytheghosts_young_eurasian_female = 'young'; onlytheghosts_old_eurasian_female = 'elder'; toigo_light_skin_male_ginger = 'boy'; onlytheghosts_old_eurasian_male = 'lined' }
$jpeg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'; $q = New-Object Drawing.Imaging.EncoderParameters 1; $q.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 88L
foreach ($zip in Get-ChildItem $From -Recurse -Filter 'skins0*.zip') {
  $z = [IO.Compression.ZipFile]::OpenRead($zip.FullName)
  foreach ($e in $z.Entries) {
    $k = ($e.FullName -split '/')[1]; if ($e.Name -notmatch '\.png$' -or $e.Name -match 'NRM|SPEC' -or -not $pick[$k]) { continue }
    $m = New-Object IO.MemoryStream; $s = $e.Open(); $s.CopyTo($m); $s.Dispose(); $img = [Drawing.Image]::FromStream($m); $w = $img.Width; $h = $img.Height
    $r = New-Object Drawing.Rectangle ([int]($U0 * $w)), ([int]((1 - $V1) * $h)), ([int](($U1 - $U0) * $w)), ([int](($V1 - $V0) * $h))
    $b = New-Object Drawing.Bitmap $r.Width, $r.Height, ([Drawing.Imaging.PixelFormat]::Format24bppRgb); $g = [Drawing.Graphics]::FromImage($b); $g.DrawImage($img, (New-Object Drawing.Rectangle 0, 0, $r.Width, $r.Height), $r, 'Pixel'); $g.Dispose()
    $f = Join-Path $to "$($pick[$k]).jpg"; $b.Save($f, $jpeg, $q); $b.Dispose(); $img.Dispose(); $m.Dispose(); "$($pick[$k]).jpg $([math]::Round((Get-Item $f).Length / 1KB)) KB"
  }
  $z.Dispose()
}
