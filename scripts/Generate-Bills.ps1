param(
    [Parameter(Mandatory = $true)]
    [string]$Month,

    [string]$BaseUrl = "http://localhost:5000",

    [string]$Email = "enterprise@mdms.example"
)

$ErrorActionPreference = "Stop"

if ($Month -notmatch '^\d{4}-(0[1-9]|1[0-2])$') {
    throw "Month must use YYYY-MM format."
}

$credential = Get-Credential `
    -UserName $Email `
    -Message "Enter Enterprise Admin credentials"

$password = $credential.GetNetworkCredential().Password

try {
    $loginBody = @{
        email = $credential.UserName
        password = $password
    } | ConvertTo-Json

    $login = Invoke-RestMethod `
        -Uri "$BaseUrl/api/auth/login" `
        -Method Post `
        -ContentType "application/json" `
        -Body $loginBody

    $headers = @{
        Authorization = "Bearer $($login.token)"
    }

    $body = @{
        month = $Month
    } | ConvertTo-Json

    $result = Invoke-RestMethod `
        -Uri "$BaseUrl/api/billing/generate" `
        -Method Post `
        -Headers $headers `
        -ContentType "application/json" `
        -Body $body

    Write-Host "Bill generation completed."

    $result | Format-List
}
finally {
    $password = $null
    $loginBody = $null
    $headers = $null
    $login = $null
}