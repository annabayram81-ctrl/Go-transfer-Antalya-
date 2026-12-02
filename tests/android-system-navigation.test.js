import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const activity = readFileSync(
  "android/app/src/main/java/com/gotransfer/antalya/MainActivity.kt",
  "utf8",
);
const baseTheme = readFileSync("android/app/src/main/res/values/styles.xml", "utf8");
const android15Theme = readFileSync(
  "android/app/src/main/res/values-v35/styles.xml",
  "utf8",
);
const strings = readFileSync("android/app/src/main/res/values/strings.xml", "utf8");

test("Android app never requests fullscreen or immersive navigation", () => {
  assert.doesNotMatch(
    activity,
    /SYSTEM_UI_FLAG_(?:HIDE_NAVIGATION|IMMERSIVE|IMMERSIVE_STICKY|FULLSCREEN)/,
  );
  assert.doesNotMatch(activity, /setDecorFitsSystemWindows\(false\)|enableEdgeToEdge/);
  assert.match(baseTheme, /android:windowFullscreen">false/);
});

test("system navigation remains visible and Android 16 insets protect WebView content", () => {
  assert.match(activity, /setDecorFitsSystemWindows\(true\)/);
  assert.match(activity, /show\(WindowInsets\.Type\.statusBars\(\) or WindowInsets\.Type\.navigationBars\(\)\)/);
  assert.match(activity, /override fun onResume\(\)[\s\S]*?keepSystemBarsVisible\(\)/);
  assert.match(activity, /override fun onWindowFocusChanged\(hasFocus: Boolean\)[\s\S]*?keepSystemBarsVisible\(\)/);
  assert.match(activity, /APPEARANCE_LIGHT_NAVIGATION_BARS/);
  assert.match(activity, /Build\.VERSION\.SDK_INT < 36/);
  assert.match(activity, /setOnApplyWindowInsetsListener/);
  assert.match(activity, /getInsets\(WindowInsets\.Type\.systemBars\(\)\)/);
  assert.doesNotMatch(android15Theme, /windowOptOutEdgeToEdgeEnforcement/);
});

test("Android release targets API 36 with a new Play version", () => {
  const buildConfig = readFileSync("android/app/build.gradle.kts", "utf8");
  assert.match(buildConfig, /compileSdk = 36/);
  assert.match(buildConfig, /targetSdk = 36/);
  assert.match(buildConfig, /versionCode = 3/);
  assert.match(buildConfig, /versionName = "1\.0\.2"/);
});

test("Android app opens the canonical site where device language is detected", () => {
  assert.match(strings, /<string name="site_url">https:\/\/gotransfer\.my\/\?source=android-app<\/string>/);
});
