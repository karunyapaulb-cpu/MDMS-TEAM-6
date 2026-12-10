param(
    [string]$BaseUrl = "http://localhost:5000/api",

    [string]$Email = "enterprise@mdms.example",

    [switch]$Execute
)

$ErrorActionPreference = "Stop"

$securePassword = Read-Host `
    "Enter Enterprise password" `
    -AsSecureString

$password = [System.Net.NetworkCredential]::new(
    "",
    $securePassword
).Password

$loginBody = @{
    email = $Email
    password = $password
} | ConvertTo-Json

try {
    $session = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post `
        -ContentType "application/json" -Body $loginBody
    $headers = @{ Authorization = "Bearer $($session.token)" }
    $password = $null
    $loginBody = $null
    Write-Host ""
    Write-Host "Retention preview"

    $preview = Invoke-RestMethod `
        -Uri "$BaseUrl/retention/preview" `
        -Method Get `
        -Headers $headers

    $preview | ConvertTo-Json -Depth 5

    if ($Execute) {
        Write-Host ""
        Write-Host "WARNING: Cleanup permanently deletes eligible records."

        $confirmation = Read-Host `
            "Type DELETE to confirm"

        if ($confirmation -ne "DELETE") {
            Write-Host "Cleanup cancelled."
            return
        }

        $result = Invoke-RestMethod `
            -Uri "$BaseUrl/retention/cleanup?confirm=true" `
            -Method Post `
            -Headers $headers

        $result | ConvertTo-Json -Depth 5
    }
    else {
        Write-Host ""
        Write-Host "Preview only. No records deleted."
    }
}
finally {
    $password = $null
    $loginBody = $null
    $securePassword.Dispose()
    $session = $null
    $headers = $null
}
