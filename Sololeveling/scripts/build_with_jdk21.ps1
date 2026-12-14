$ErrorActionPreference = "Continue"

$baseDir = "C:\Users\HP\.monarch_build"
$jdkDir = "$baseDir\jdk21"
$sdkDir = "$baseDir\android-sdk"
$cmdlineToolsDir = "$sdkDir\cmdline-tools\latest"

# 1. Download & Extract JDK 21 if not present
if (-not (Test-Path "$jdkDir\bin\java.exe")) {
    Write-Host "==> Téléchargement OpenJDK 21 LTS..."
    $jdkZip = "$baseDir\jdk21.zip"
    curl.exe -L "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk" -o $jdkZip
    Write-Host "==> Extraction OpenJDK 21..."
    New-Item -ItemType Directory -Path "$baseDir\jdk21_temp" -Force | Out-Null
    tar.exe -xf $jdkZip -C "$baseDir\jdk21_temp"
    $extractedFolder = (Get-ChildItem -Path "$baseDir\jdk21_temp" | Select-Object -First 1).FullName
    Move-Item -Path $extractedFolder -Destination $jdkDir -Force
    Remove-Item "$baseDir\jdk21_temp", $jdkZip -Recurse -Force
}

Write-Host "==> Java 21 opérationnel."

# Set environments
$env:JAVA_HOME = $jdkDir
$env:PATH = "$jdkDir\bin;$cmdlineToolsDir\bin;" + $env:PATH
$env:ANDROID_HOME = $sdkDir

# Run Gradle build
Write-Host "==> Compilation native de l'APK via Gradle avec Java 21 & Android SDK..."
Set-Location "C:\Users\HP\Desktop\Sololeveling\android"
& ".\gradlew.bat" assembleDebug --no-daemon

$apkPath = "C:\Users\HP\Desktop\Sololeveling\android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apkPath) {
    Copy-Item -Path $apkPath -Destination "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk" -Force
    Write-Host "`n****************************************************************"
    Write-Host "VICTOIRE ! L'APK EST OFFICIELLEMENT GÉNÉRÉ :"
    Write-Host "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk"
    Write-Host "****************************************************************"
} else {
    $found = Get-ChildItem -Path "C:\Users\HP\Desktop\Sololeveling\android" -Filter "*.apk" -Recurse | Select-Object -First 1
    if ($found) {
        Copy-Item -Path $found.FullName -Destination "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk" -Force
        Write-Host "`nVICTOIRE ! L'APK EST GÉNÉRÉ : C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk"
    } else {
        Write-Error "Échec."
    }
}
