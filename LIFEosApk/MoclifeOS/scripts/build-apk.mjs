import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src/app/api");
const apiTempDir = path.join(root, "src/app/_api_temp");
const proxyFile = path.join(root, "src/proxy.ts");
const proxyTempFile = path.join(root, "src/_proxy_temp.ts");

console.log("=== Compilation FinanceOS APK (100% Hors-Ligne) ===");

let apiMoved = false;
let proxyMoved = false;

try {
  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, apiTempDir);
    apiMoved = true;
  }
  if (fs.existsSync(proxyFile)) {
    fs.renameSync(proxyFile, proxyTempFile);
    proxyMoved = true;
  }

  console.log("1. Generation du bundle web statique (Next.js export)...");
  execSync("npx next build", {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, BUILD_TARGET: "apk" },
  });
} finally {
  if (apiMoved && fs.existsSync(apiTempDir)) {
    fs.renameSync(apiTempDir, apiDir);
  }
  if (proxyMoved && fs.existsSync(proxyTempFile)) {
    fs.renameSync(proxyTempFile, proxyFile);
  }
}

console.log("2. Synchronisation Capacitor Android...");
execSync("npx cap sync android", { cwd: root, stdio: "inherit" });

console.log("3. Compilation Gradle APK...");
const gradlewCmd = process.platform === "win32" ? ".\\gradlew.bat assembleDebug" : "./gradlew assembleDebug";
execSync(gradlewCmd, {
  cwd: path.join(root, "android"),
  stdio: "inherit",
});

const builtApk = path.join(root, "android/app/build/outputs/apk/debug/app-debug.apk");
const destApk = path.join(root, "FinanceOS.apk");

if (fs.existsSync(builtApk)) {
  fs.copyFileSync(builtApk, destApk);
  const sizeMb = (fs.statSync(destApk).size / (1024 * 1024)).toFixed(2);
  console.log(`\n=== SUCCES ! ===\nAPK genere : ${destApk} (${sizeMb} Mo)`);
} else {
  console.error("Erreur : le fichier APK n'a pas ete trouve.");
}
