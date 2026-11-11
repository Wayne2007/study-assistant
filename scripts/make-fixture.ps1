param([Parameter(Mandatory=$true)][string]$OutputFile, [int]$SlideCount = 8, [switch]$Legacy)
$ErrorActionPreference = 'Stop'
if (Get-Process -Name POWERPNT,wpp -ErrorAction SilentlyContinue) { throw 'PowerPoint is busy. Close it before running the integration fixture generator.' }
$pptFixtureApp = New-Object -ComObject PowerPoint.Application
$pptFixtureApp.AutomationSecurity = 3
$deckFixture = $null
try {
    $deckFixture = $pptFixtureApp.Presentations.Add(0)
    $deckFixture.PageSetup.SlideWidth = 960
    $deckFixture.PageSetup.SlideHeight = 540
    $lines = @(
      @('Chapter 1 - Limits', 'Synthetic integration fixture. Not a real teacher course.'),
      @('Example - a higher order limit', 'Find lim(x -> 0) [exp(x)-1-x-x^2/2] / x^3.'),
      @('Solution - continue previous example', 'exp(x)=1+x+x^2/2+x^3/6+o(x^3). The answer is 1/6.'),
      @('Method', 'Check the order of cancellation before choosing a Taylor expansion.'),
      @('Example - a simple limit', 'Find lim(x -> 1) (x^2+1).'),
      @('Solution', 'By continuity, the answer is 2.'),
      @('Review', 'Compare direct substitution with Taylor expansion.'),
      @('End of chapter', 'A synthetic fixture for import, previews, and resumable AI jobs.')
    )
    if ($SlideCount -ge 18) {
        $lines[0] = @('Chapter 1 - Taylor expansion', 'For exp(x), use the Taylor expansion at 0 through order three, with o(x^3) remainder. Smoothness is required.')
        $lines[7] = @('Example B - full problem begins', 'Find lim(x -> 0) [sin(x)-x] / x^3. The solution continues through slide 14.')
        $lines += ,@('Example B - continuation 1', 'sin(x)=x-x^3/6+o(x^3).')
        $lines += ,@('Example B - continuation 2', 'Subtract x before using an equivalent infinitesimal.')
        $lines += ,@('Example B - continuation 3', 'The numerator is -x^3/6+o(x^3).')
        $lines += ,@('Example B - continuation 4', 'Divide by x^3 for x nonzero.')
        $lines += ,@('Example B - continuation 5', 'The remainder divided by x^3 tends to zero.')
        $lines += ,@('Example B - final conclusion', 'The answer is -1/6. This completes the seven-slide example.')
        $lines += ,@('Chapter 2 - derivative theorem', 'For a positive integer n, d(x^n)/dx=n*x^(n-1).')
        $lines += ,@('Derivative theorem - conditions', 'For positive integer powers, the function is differentiable on the real line.')
        $lines += ,@('Example C - derivative', 'Find the derivative of x^3.')
        $lines += ,@('Example C - answer', 'The derivative is 3*x^2.')
    }
    foreach ($pair in $lines) {
        $slideFixture = $deckFixture.Slides.Add($deckFixture.Slides.Count + 1, 12)
        $headingFixture = $slideFixture.Shapes.AddTextbox(1, 50, 55, 860, 100)
        $headingFixture.TextFrame.TextRange.Text = $pair[0]
        $headingFixture.TextFrame.TextRange.Font.Size = 30
        $bodyFixture = $slideFixture.Shapes.AddTextbox(1, 50, 180, 860, 250)
        $bodyFixture.TextFrame.TextRange.Text = $pair[1]
        $bodyFixture.TextFrame.TextRange.Font.Size = 24
    }
    $fixtureFormat = if ($Legacy) { 1 } else { 24 }
    $deckFixture.SaveAs($OutputFile, $fixtureFormat)
} finally {
    if ($deckFixture) { $deckFixture.Close(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($deckFixture) }
    if ($pptFixtureApp.Presentations.Count -eq 0) { $pptFixtureApp.Quit() }
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($pptFixtureApp)
    [GC]::Collect(); [GC]::WaitForPendingFinalizers()
}
