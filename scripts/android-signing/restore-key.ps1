[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$ArchivePath,

    [string]$DestinationPath = (Join-Path $env:USERPROFILE 'Documents\Android-Keys\GoTransfer\gotransfer-upload-2026.p12')
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $ArchivePath -PathType Leaf)) {
    throw "Encrypted signing backup not found: $ArchivePath"
}

$securePassword = Read-Host 'Enter the offline GoTransfer master password' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    $payload = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $ArchivePath))
    $magic = [Text.Encoding]::ASCII.GetString($payload, 0, 8)

    if ($magic -ne 'GTSAFE01') {
        throw 'This is not a supported GoTransfer signing backup.'
    }

    $salt = $payload[8..23]
    $nonce = $payload[24..35]
    $tag = $payload[36..51]
    $ciphertext = $payload[52..($payload.Length - 1)]
    $plaintext = [byte[]]::new($ciphertext.Length)
    $kdf = [Security.Cryptography.Rfc2898DeriveBytes]::new(
        $password,
        $salt,
        600000,
        [Security.Cryptography.HashAlgorithmName]::SHA256
    )
    $key = $kdf.GetBytes(32)
    $aes = [Security.Cryptography.AesGcm]::new($key, 16)
    $aes.Decrypt($nonce, $ciphertext, $tag, $plaintext)

    $destinationDirectory = Split-Path -Parent $DestinationPath
    New-Item -ItemType Directory -Force -Path $destinationDirectory | Out-Null
    [IO.File]::WriteAllBytes($DestinationPath, $plaintext)
    Write-Host "GoTransfer upload key restored to: $DestinationPath"
} finally {
    if ($passwordPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $password = $null
}
