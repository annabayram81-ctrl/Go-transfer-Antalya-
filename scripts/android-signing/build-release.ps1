[CmdletBinding()]
param(
    [string]$KeyPath = (Join-Path $env:USERPROFILE 'Documents\Android-Keys\GoTransfer\gotransfer-upload-2026.p12')
)

$ErrorActionPreference = 'Stop'
$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$androidRoot = Join-Path $projectRoot 'android'
$portableJavaRoot = Join-Path $projectRoot '.codex-bin\microsoft-jdk17\jdk-17.0.20.1+1'
$portableGradle = Join-Path $projectRoot '.codex-bin\gradle-8.13\gradle-8.13\bin\gradle.bat'
$androidSdkRoot = Join-Path $projectRoot '.codex-bin\android-sdk'

if (-not (Test-Path -LiteralPath $KeyPath -PathType Leaf)) {
    throw 'The GoTransfer upload key is missing. Restore it from the private encrypted backup first.'
}

$securePassword = Read-Host 'Enter the offline GoTransfer master password' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer).Trim()
    # Documents can silently replace the ASCII hyphen with a typographic dash.
    # Normalize visually similar dash characters before using the saved passphrase.
    $password = $password -replace '[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]', '-'
    $env:GOTRANSFER_STORE_FILE = $KeyPath
    $env:GOTRANSFER_STORE_PASSWORD = $password
    $env:GOTRANSFER_KEY_ALIAS = 'gotransfer-upload-2026'
    $env:GOTRANSFER_KEY_PASSWORD = $password

    if (Test-Path -LiteralPath $androidSdkRoot -PathType Container) {
        $env:ANDROID_HOME = $androidSdkRoot
        $env:ANDROID_SDK_ROOT = $androidSdkRoot
    }

    if (-not $env:JAVA_HOME -and (Test-Path -LiteralPath (Join-Path $portableJavaRoot 'bin\java.exe'))) {
        $env:JAVA_HOME = $portableJavaRoot
        $env:Path = "$(Join-Path $portableJavaRoot 'bin');$env:Path"
    }

    $wrapper = Join-Path $androidRoot 'gradlew.bat'
    if (Test-Path -LiteralPath $wrapper) {
        $gradleCommand = $wrapper
    } elseif (Test-Path -LiteralPath $portableGradle) {
        $gradleCommand = $portableGradle
    } else {
        $installedGradle = Get-Command 'gradle.bat' -ErrorAction SilentlyContinue
        if ($null -eq $installedGradle) {
            $installedGradle = Get-Command 'gradle' -ErrorAction SilentlyContinue
        }
        if ($null -eq $installedGradle) {
            throw 'Gradle 8.13 is missing. Install Android Studio or Gradle 8.13, then run this script again.'
        }
        $gradleCommand = $installedGradle.Source
    }

    Push-Location $androidRoot
    try {
        & $gradleCommand ':app:bundleRelease' '--no-daemon'
        if ($LASTEXITCODE -ne 0) {
            throw "Android release build failed with exit code $LASTEXITCODE."
        }

        $bundlePath = Join-Path $androidRoot 'app\build\outputs\bundle\release\app-release.aab'
        if (-not (Test-Path -LiteralPath $bundlePath -PathType Leaf)) {
            throw 'Gradle completed, but the release app bundle was not created.'
        }

        Write-Host "Signed release bundle created: $bundlePath" -ForegroundColor Green
    } finally {
        Pop-Location
    }
} finally {
    Remove-Item Env:GOTRANSFER_STORE_FILE -ErrorAction SilentlyContinue
    Remove-Item Env:GOTRANSFER_STORE_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:GOTRANSFER_KEY_ALIAS -ErrorAction SilentlyContinue
    Remove-Item Env:GOTRANSFER_KEY_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:ANDROID_HOME -ErrorAction SilentlyContinue
    Remove-Item Env:ANDROID_SDK_ROOT -ErrorAction SilentlyContinue
    if ($passwordPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $password = $null
}
