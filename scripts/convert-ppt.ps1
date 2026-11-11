param(
    [Parameter(Mandatory=$true)][string]$InputFile,
    [Parameter(Mandatory=$true)][string]$OutputFile,
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [Parameter(Mandatory=$true)][string]$CancelFile
)
$ErrorActionPreference = 'Stop'
if (Get-Process -Name POWERPNT,wpp -ErrorAction SilentlyContinue) { Write-Output 'BUSY'; exit 3 }
$pptConvertApp = $null
$deckConvert = $null
$convertCode = 0
function Test-ConversionCancel {
    if (Test-Path -LiteralPath $CancelFile) { throw 'CANCELED' }
}
try {
    Test-ConversionCancel
    $pptConvertApp = New-Object -ComObject PowerPoint.Application
    $pptConvertApp.AutomationSecurity = 3
    $pptConvertApp.DisplayAlerts = 1
    Test-ConversionCancel
    # Only open the application's local copy, read-only and without a visible editor.
    $deckConvert = $pptConvertApp.Presentations.Open($InputFile, -1, 0, 0)
    Test-ConversionCancel
    if ($deckConvert.Slides.Count -eq 0 -or $deckConvert.Slides.Count -gt 500) { throw 'PAGE_LIMIT' }
    # ppSaveAsOpenXMLPresentation = 24. This creates a new file; it never renames the input.
    $deckConvert.SaveCopyAs($OutputFile, 24)
    Test-ConversionCancel
    for ($convertSlideIndex = 1; $convertSlideIndex -le $deckConvert.Slides.Count; $convertSlideIndex++) {
        Test-ConversionCancel
        $convertImage = Join-Path $OutputDirectory ("slide-{0}.png" -f $convertSlideIndex)
        $deckConvert.Slides.Item($convertSlideIndex).Export($convertImage, 'PNG', 1440)
    }
    Write-Output 'OK'
} catch {
    if ($_.Exception.Message -eq 'CANCELED') { Write-Output 'CANCELED'; $convertCode = 6 }
    elseif ($_.Exception.Message -eq 'PAGE_LIMIT') { Write-Output 'PAGE_LIMIT'; $convertCode = 7 }
    elseif (-not $pptConvertApp) { Write-Output 'MISSING'; $convertCode = 4 }
    else { Write-Output 'FAILED'; $convertCode = 5 }
} finally {
    if ($deckConvert) {
        try { $deckConvert.Close() } catch {}
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($deckConvert)
    }
    if ($pptConvertApp) {
        try { if ($pptConvertApp.Presentations.Count -eq 0) { $pptConvertApp.Quit() } } catch {}
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($pptConvertApp)
    }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
exit $convertCode
