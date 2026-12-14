$ErrorActionPreference = "Continue"

$baseDir = "C:\Users\HP\.monarch_build"
$jdkDir = "$baseDir\jdk17"
$sdkDir = "$baseDir\android-sdk"
$cmdlineToolsDir = "$sdkDir\cmdline-tools\latest"

Write-Host "==> Configuration de l'environnement Java 17 & Android SDK..."
$env:JAVA_HOME = $jdkDir
$env:PATH = "$jdkDir\bin;$cmdlineToolsDir\bin;" + $env:PATH
$env:ANDROID_HOME = $sdkDir

# Pre-create all Android SDK licenses so it NEVER prompts
$licensesDir = "$sdkDir\licenses"
New-Item -ItemType Directory -Path $licensesDir -Force | Out-Null

$androidSdkLicense = @"
89386a27601033114e77780249e84e5d4db86c47
24333f8a63b6825ea9c5514f83c2829b004d1fee
d56f5187479451eabf01fb78ba6edcb7715d979b
"@

$androidSdkPreview = "84831b9409646a256e373b76982914c930ccddc4"

Set-Content -Path "$licensesDir\android-sdk-license" -Value $androidSdkLicense
Set-Content -Path "$licensesDir\android-sdk-preview-license" -Value $androidSdkPreview

Write-Host "==> Licences Android validées."

# Install platforms;android-34, build-tools;34.0.0, platform-tools
Write-Host "==> Téléchargement et installation de Platform 34 et Build-Tools 34.0.0..."
$sdkManager = "$cmdlineToolsDir\bin\sdkmanager.bat"
& "$sdkManager" --sdk_root="$sdkDir" "platforms;android-34" "build-tools;34.0.0" "platform-tools"

# Set local.properties in android/
$localProps = "sdk.dir=" + $sdkDir.Replace("\", "\\")
Set-Content -Path "C:\Users\HP\Desktop\Sololeveling\android\local.properties" -Value $localProps

# Run Gradle build
Write-Host "==> Compilation native de SilentMonarch.apk via Gradle..."
Set-Location "C:\Users\HP\Desktop\Sololeveling\android"
$env:JAVA_HOME = $jdkDir
& ".\gradlew.bat" assembleDebug --no-daemon

$apkPath = "C:\Users\HP\Desktop\Sololeveling\android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apkPath) {
    Copy-Item -Path $apkPath -Destination "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk" -Force
    Write-Host "`n****************************************************************"
    Write-Host "SUCCESS! L'APK EST COMPILÉ AVEC SUCCÈS :"
    Write-Host "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk"
    Write-Host "****************************************************************"
} else {
    Write-Host "Recherche de l'APK dans le dossier build..."
    $found = Get-ChildItem -Path "C:\Users\HP\Desktop\Sololeveling\android" -Filter "*.apk" -Recurse | Select-Object -First 1
    if ($found) {
        Copy-Item -Path $found.FullName -Destination "C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk" -Force
        Write-Host "`nSUCCESS! L'APK EST COMPILÉ : C:\Users\HP\Desktop\Sololeveling\SilentMonarch.apk"
    } else {
        Write-Error "Échec de compilation."
    }
}
