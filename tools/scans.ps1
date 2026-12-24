# Turns ambientCG scans (CC0) into the small textures in public/scans.
# powershell -File tools/scans.ps1 <folder with NAME_Color.jpg, NAME_NormalGL.jpg and NAME_Displacement.jpg>
# <name>.jpg:       red and green = slope of the surface, blue = its tone (colour and height together)
# <name>-photo.jpg: the colour of the scan, evened out so that its average is a quarter grey; it tints whatever it is put on
param([Parameter(Mandatory)][string]$From)
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging; using System.Linq; using System.Runtime.InteropServices;
public static class Scan {
  const int N = 512;
  static byte[] Read(string f) { using (var i = Image.FromFile(f)) using (var b = new Bitmap(N, N, PixelFormat.Format24bppRgb)) { using (var g = Graphics.FromImage(b)) using (var w = new ImageAttributes()) { w.SetWrapMode(WrapMode.TileFlipXY); g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality; g.DrawImage(i, new Rectangle(0, 0, N, N), 0, 0, i.Width, i.Height, GraphicsUnit.Pixel, w); } var d = b.LockBits(new Rectangle(0, 0, N, N), ImageLockMode.ReadOnly, b.PixelFormat); var o = new byte[N * N * 3]; for (int y = 0; y < N; y++) Marshal.Copy(d.Scan0 + y * d.Stride, o, y * N * 3, N * 3); b.UnlockBits(d); return o; } }
  static void Write(string f, byte[] o) { using (var b = new Bitmap(N, N, PixelFormat.Format24bppRgb)) { var d = b.LockBits(new Rectangle(0, 0, N, N), ImageLockMode.WriteOnly, b.PixelFormat); for (int y = 0; y < N; y++) Marshal.Copy(o, y * N * 3, d.Scan0 + y * d.Stride, N * 3); b.UnlockBits(d); var p = new EncoderParameters(1); p.Param[0] = new EncoderParameter(Encoder.Quality, 90L); b.Save(f, ImageCodecInfo.GetImageEncoders().First(c => c.MimeType == "image/jpeg"), p); } }
  static double[] Even(double[] a) { double m = a.Average(), s = Math.Sqrt(a.Average(v => (v - m) * (v - m))) + 1e-6; return a.Select(v => (v - m) / s).ToArray(); }
  static byte B(double v) { return (byte)Math.Max(0, Math.Min(255, Math.Round(v))); }
  static double Lin(double c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.Pow((c + .055) / 1.055, 2.4); }
  static double Srgb(double c) { return 255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.Pow(c, 1 / 2.4) - .055); }
  // slope: how strong the relief is, tone and spread: average and variation of the blue channel, colour: how much of the tone comes from the picture
  public static void Bake(string from, string name, double slope, double tone, double spread, double colour, bool photo, string to) {
    byte[] c = Read(from + "_Color.jpg"), n = Read(from + "_NormalGL.jpg"), h = Read(from + "_Displacement.jpg"), o = new byte[N * N * 3]; int L = N * N;
    var l = new double[L]; var k = new double[L]; var sx = new double[L]; var sy = new double[L];
    for (int i = 0; i < L; i++) { l[i] = .114 * c[i * 3] + .587 * c[i * 3 + 1] + .299 * c[i * 3 + 2]; k[i] = h[i * 3]; double z = Math.Max(.2, n[i * 3] / 127.5 - 1); sx[i] = -(n[i * 3 + 2] / 127.5 - 1) / z; sy[i] = -(n[i * 3 + 1] / 127.5 - 1) / z; }
    l = Even(l); k = Even(k); double mx = sx.Average(), my = sy.Average(), r = Math.Sqrt(sx.Zip(sy, (a, b) => ((a - mx) * (a - mx) + (b - my) * (b - my)) / 2).Average()) + 1e-6;
    for (int i = 0; i < L; i++) { o[i * 3 + 2] = B(128 + (sx[i] - mx) / r * slope); o[i * 3 + 1] = B(128 + (sy[i] - my) / r * slope); o[i * 3] = B(255 * (tone + spread * (l[i] * colour + k[i] * (1 - colour)))); }
    Write(to + "\\" + name + ".jpg", o); if (!photo) return;
    for (int e = 0; e < 3; e++) { double m = 0; for (int i = 0; i < L; i++) m += Lin(c[i * 3 + e]); m /= L; for (int i = 0; i < L; i++) o[i * 3 + e] = B(Srgb(Math.Min(1, Lin(c[i * 3 + e]) / m * .25))); }
    Write(to + "\\" + name + "-photo.jpg", o);
  }
}
'@
$to = Join-Path (Split-Path $PSScriptRoot) 'public\scans'; New-Item -ItemType Directory -Force $to | Out-Null; $From = (Resolve-Path $From).Path
#             scan          name        slope tone spread colour photo
foreach ($s in @(
    @('Fabric085',   'fabric',    24, .50, .17, .5, $false),
    @('Leather037',  'leather',   22, .50, .19, .2, $false),
    @('Leather026',  'blackhide', 24, .50, .19, .4, $false),
    @('Metal049A',   'metal',      7, .72, .07, .6, $false),
    @('Metal063',    'worn',      10, .66, .13, .8, $false),
    @('Bricks105',   'brick',     27, .70, .20, .2, $true),
    @('Asphalt033',  'asphalt',   16, .62, .17, .5, $true),
    @('Concrete048', 'concrete',   9, .68, .14, .6, $true))) { [Scan]::Bake((Join-Path $From $s[0]), $s[1], $s[2], $s[3], $s[4], $s[5], $s[6], $to) }
Get-ChildItem $to | ForEach-Object { "$($_.Name) $([math]::Round($_.Length / 1KB)) KB" }
