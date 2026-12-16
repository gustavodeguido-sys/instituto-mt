# Gera os ícones do PWA (instalação como app) e o favicon a partir do símbolo do
# instituto, recortado de src/assets/simbolo_imt.png, sobre o gradiente verde-água do login.
#
# Rodar de dentro de frontend/ (Windows PowerShell):
#   powershell -ExecutionPolicy Bypass -File scripts/gerar-icones.ps1
#
# A origem é pequena (o símbolo tem ~128x106 px), então os ícones grandes ficam um
# pouco suaves. Com o logo em resolução maior (ex.: exportado do Figma), troque
# $origem e $recorte abaixo e rode de novo.

Add-Type -AssemblyName System.Drawing

$raiz = Split-Path -Parent $PSScriptRoot
$origem = Join-Path $raiz 'src/assets/simbolo_imt.png'
$destino = Join-Path $raiz 'public'

# Região do símbolo (fígado) dentro da imagem: x, y, largura, altura.
# O texto "INSTITUTO MAIS TRANSPLANTES" começa depois da coluna 163.
$recorte = New-Object System.Drawing.Rectangle 19, 5, 128, 106

# Mesmas cores do gradiente da tela de login.
$corTopo = [System.Drawing.ColorTranslator]::FromHtml('#0bb8a9')
$corBase = [System.Drawing.ColorTranslator]::FromHtml('#05524b')

function Novo-Icone {
    param(
        [string]$arquivo,
        [int]$tamanho,
        # Fração da largura do ícone ocupada pelo símbolo.
        [double]$escala,
        # Raio dos cantos como fração do tamanho; 0 = quadrado cheio (ícone "maskable",
        # que o sistema recorta no formato que quiser).
        [double]$raio
    )

    $bmp = New-Object System.Drawing.Bitmap $tamanho, $tamanho
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $area = New-Object System.Drawing.Rectangle 0, 0, $tamanho, $tamanho
    $pincel = New-Object System.Drawing.Drawing2D.LinearGradientBrush $area, $corTopo, $corBase, 90.0

    if ($raio -gt 0) {
        $d = [int]($tamanho * $raio * 2)
        $caminho = New-Object System.Drawing.Drawing2D.GraphicsPath
        $caminho.AddArc(0, 0, $d, $d, 180, 90)
        $caminho.AddArc($tamanho - $d - 1, 0, $d, $d, 270, 90)
        $caminho.AddArc($tamanho - $d - 1, $tamanho - $d - 1, $d, $d, 0, 90)
        $caminho.AddArc(0, $tamanho - $d - 1, $d, $d, 90, 90)
        $caminho.CloseFigure()
        $g.FillPath($pincel, $caminho)
    } else {
        $g.FillRectangle($pincel, $area)
    }

    # Símbolo centralizado, mantendo a proporção do recorte.
    $largura = $tamanho * $escala
    $altura = $largura * $recorte.Height / $recorte.Width
    $alvo = New-Object System.Drawing.RectangleF (($tamanho - $largura) / 2), (($tamanho - $altura) / 2), $largura, $altura
    $g.DrawImage($script:simbolo, $alvo, $recorte, [System.Drawing.GraphicsUnit]::Pixel)

    $bmp.Save((Join-Path $destino $arquivo), [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose(); $pincel.Dispose()
    Write-Host "gerado: public/$arquivo"
}

$script:simbolo = [System.Drawing.Image]::FromFile($origem)
try {
    Novo-Icone -arquivo 'pwa-192x192.png'          -tamanho 192 -escala 0.64 -raio 0.22
    Novo-Icone -arquivo 'pwa-512x512.png'          -tamanho 512 -escala 0.64 -raio 0.22
    # Maskable: o conteúdo precisa caber no círculo central de 80%, então o símbolo é menor.
    Novo-Icone -arquivo 'maskable-icon-512x512.png' -tamanho 512 -escala 0.50 -raio 0
    Novo-Icone -arquivo 'favicon.png'              -tamanho 64  -escala 0.76 -raio 0.22
} finally {
    $script:simbolo.Dispose()
}
