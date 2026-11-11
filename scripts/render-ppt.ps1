param([Parameter(Mandatory=$true)][string]$InputFile, [Parameter(Mandatory=$true)][string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
# Avoid attaching to or closing a PowerPoint session the user is working in.
if (Get-Process -Name POWERPNT,wpp -ErrorAction SilentlyContinue) { Write-Output 'BUSY'; exit 3 }
$pptApp = $null
$deck = $null
try {
    $pptApp = New-Object -ComObject PowerPoint.Application
    $pptApp.AutomationSecurity = 3
    $deck = $pptApp.Presentations.Open($InputFile, -1, 0, 0)
    for ($slideIndex = 1; $slideIndex -le $deck.Slides.Count; $slideIndex++) {
        $imageFile = Join-Path $OutputDirectory ("slide-{0}.png" -f $slideIndex)
        $deck.Slides.Item($slideIndex).Export($imageFile, 'PNG', 1440)
    }
    Write-Output 'OK'
} finally {
    if ($deck) { $deck.Close(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($deck) }
    if ($pptApp) {
        if ($pptApp.Presentations.Count -eq 0) { $pptApp.Quit() }
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($pptApp)
    }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
