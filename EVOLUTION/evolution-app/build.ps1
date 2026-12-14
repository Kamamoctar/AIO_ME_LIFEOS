param(
    [string]$Configuration = "release"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$SdkRoot = if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "C:\Users\HP\AppData\Local\Android\Sdk" }
$BuildTools = Join-Path $SdkRoot "build-tools\35.0.0"
$AndroidJar = Join-Path $SdkRoot "platforms\android-35\android.jar"
$BuildDir = Join-Path $ProjectRoot "build"
$DistDir = Join-Path $ProjectRoot "dist"
$SourceRoot = Join-Path $ProjectRoot "app\src\main"
$KeystoreDir = Join-Path $ProjectRoot "signing"
$Keystore = Join-Path $KeystoreDir "evolution-dev.jks"

if (-not (Test-Path $AndroidJar)) { throw "Android API 35 introuvable : $AndroidJar" }
foreach ($tool in @("aapt2.exe", "d8.bat", "zipalign.exe", "apksigner.bat")) {
    if (-not (Test-Path (Join-Path $BuildTools $tool))) { throw "Outil Android introuvable : $tool" }
}

$resolvedProject = [IO.Path]::GetFullPath($ProjectRoot)
$resolvedBuild = [IO.Path]::GetFullPath($BuildDir)
if (-not $resolvedBuild.StartsWith($resolvedProject + [IO.Path]::DirectorySeparatorChar)) {
    throw "Répertoire de build non sûr : $resolvedBuild"
}
if (Test-Path $BuildDir) { Remove-Item -LiteralPath $BuildDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $BuildDir, $DistDir, $KeystoreDir | Out-Null

$CompiledRes = Join-Path $BuildDir "resources.zip"
$UnsignedApk = Join-Path $BuildDir "unsigned.apk"
$AlignedApk = Join-Path $BuildDir "aligned.apk"
$GenDir = Join-Path $BuildDir "generated"
$ClassesDir = Join-Path $BuildDir "classes"
$DexDir = Join-Path $BuildDir "dex"
$ClassesJar = Join-Path $BuildDir "classes.jar"
$OutputApk = Join-Path $DistDir "Zone-Evolution-v1.7.apk"
New-Item -ItemType Directory -Force -Path $GenDir, $ClassesDir, $DexDir | Out-Null

& (Join-Path $BuildTools "aapt2.exe") compile --dir (Join-Path $SourceRoot "res") -o $CompiledRes
if ($LASTEXITCODE -ne 0) { throw "Échec de compilation des ressources" }

& (Join-Path $BuildTools "aapt2.exe") link -o $UnsignedApk -I $AndroidJar --manifest (Join-Path $SourceRoot "AndroidManifest.xml") --java $GenDir --min-sdk-version 24 --target-sdk-version 35 --version-code 7 --version-name "1.7" --auto-add-overlay -A (Join-Path $SourceRoot "assets") -R $CompiledRes
if ($LASTEXITCODE -ne 0) { throw "Échec de création de l'APK" }

$JavaFiles = @((Get-ChildItem (Join-Path $SourceRoot "java") -Recurse -Filter "*.java").FullName) + @((Join-Path $GenDir "com\zoneevolution\app\R.java"))
& javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $AndroidJar -d $ClassesDir $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "Échec de compilation Java" }

& jar cf $ClassesJar -C $ClassesDir .
if ($LASTEXITCODE -ne 0) { throw "Échec de création du JAR" }
& (Join-Path $BuildTools "d8.bat") --lib $AndroidJar --min-api 24 --output $DexDir $ClassesJar
if ($LASTEXITCODE -ne 0) { throw "Échec de génération DEX" }
& jar uf $UnsignedApk -C $DexDir classes.dex
if ($LASTEXITCODE -ne 0) { throw "Échec d'insertion du DEX" }

& (Join-Path $BuildTools "zipalign.exe") -f -p 4 $UnsignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "Échec zipalign" }

# ---------------------------------------------------------------------------
# Signature — AUCUN secret en clair dans le dépôt.
# Le keystore est lu via EVOLUTION_KEYSTORE_PATH (jamais committé) et les
# mots de passe via les variables d'environnement :
#   EVOLUTION_KEYSTORE_PASS : mot de passe du magasin de clés
#   EVOLUTION_KEY_PASS      : mot de passe de la clé (défaut : KEYSTORE_PASS)
#   EVOLUTION_KEY_ALIAS     : alias de la clé (défaut : evolution)
# ---------------------------------------------------------------------------
if (-not $env:EVOLUTION_KEYSTORE_PATH) { $env:EVOLUTION_KEYSTORE_PATH = $Keystore }
$KeyAlias = if ($env:EVOLUTION_KEY_ALIAS) { $env:EVOLUTION_KEY_ALIAS } else { "evolution" }
if (-not $env:EVOLUTION_KEYSTORE_PASS) {
    throw "Définissez EVOLUTION_KEYSTORE_PASS (et EVOLUTION_KEY_PASS si différent) avant de signer."
}
if (-not $env:EVOLUTION_KEY_PASS) { $env:EVOLUTION_KEY_PASS = $env:EVOLUTION_KEYSTORE_PASS }

if (-not (Test-Path $env:EVOLUTION_KEYSTORE_PATH)) {
    & keytool -genkeypair -keystore $env:EVOLUTION_KEYSTORE_PATH -alias $KeyAlias -keyalg RSA -keysize 2048 -validity 10000 -storepass $env:EVOLUTION_KEYSTORE_PASS -keypass $env:EVOLUTION_KEY_PASS -dname "CN=Zone Evolution, OU=Development, O=Personal, L=Local, ST=Local, C=FR"
    if ($LASTEXITCODE -ne 0) { throw "Échec de création de la clé de signature" }
}

& (Join-Path $BuildTools "apksigner.bat") sign --ks $env:EVOLUTION_KEYSTORE_PATH --ks-key-alias $KeyAlias --ks-pass "pass:$($env:EVOLUTION_KEYSTORE_PASS)" --key-pass "pass:$($env:EVOLUTION_KEY_PASS)" --out $OutputApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "Échec de signature" }
& (Join-Path $BuildTools "apksigner.bat") verify --verbose --print-certs $OutputApk
if ($LASTEXITCODE -ne 0) { throw "APK invalide après signature" }

Write-Host "APK créé : $OutputApk"
