param(
    [ValidateRange(10, 30)]
    [int]$IntervalSeconds = 15,

    [ValidateRange(0, 1)]
    [double]$SpikeProbability = 0.03,

    [ValidateRange(0, 1)]
    [double]$GapProbability = 0.05
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$project = Join-Path `
    $root "backend/MDMS.API"

$env:ReadingSimulator__Enabled = "true"

$env:ReadingSimulator__IntervalSeconds = `
    $IntervalSeconds.ToString()

$env:ReadingSimulator__SpikeProbability = `
    $SpikeProbability.ToString(
        [System.Globalization.CultureInfo]::InvariantCulture
    )

$env:ReadingSimulator__GapProbability = `
    $GapProbability.ToString(
        [System.Globalization.CultureInfo]::InvariantCulture
    )

Write-Host ""
Write-Host "Starting MDMS reading simulator"
Write-Host "Interval: $IntervalSeconds seconds"
Write-Host "Press Ctrl+C to stop."
Write-Host ""

try {
    dotnet run --project $project --urls "http://localhost:5000/"
}
finally {
    Remove-Item Env:ReadingSimulator__Enabled `
        -ErrorAction SilentlyContinue

    Remove-Item Env:ReadingSimulator__IntervalSeconds `
        -ErrorAction SilentlyContinue

    Remove-Item Env:ReadingSimulator__SpikeProbability `
        -ErrorAction SilentlyContinue

    Remove-Item Env:ReadingSimulator__GapProbability `
        -ErrorAction SilentlyContinue
}