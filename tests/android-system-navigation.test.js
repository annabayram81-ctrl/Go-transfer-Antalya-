import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const activityPath = "android/app/src/main/java/com/gotransfer/antalya/MainActivity.kt";
const activity = readFileSync(activityPath, "utf8");
const manifest = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
const themes = [
  "android/app/src/main/res/values/styles.xml",
  "android/app/src/main/res/values-v31/styles.xml",
  "android/app/src/main/res/values-v35/styles.xml",
  "android/app/src/main/res/values-night/styles.xml",
  "android/app/src/main/res/values-night-v31/styles.xml",
  "android/app/src/main/res/values-night-v35/styles.xml",
].map((path) => readFileSync(path, "utf8"));

test("does not request fullscreen or immersive system UI", () => {
  assert.doesNotMatch(
    activity,
    /SYSTEM_UI_FLAG_(?:HIDE_NAVIGATION|IMMERSIVE|IMMERSIVE_STICKY|FULLSCREEN|LAYOUT_HIDE_NAVIGATION)/,
  );
  assert.doesNotMatch(activity, /\.hide\s*\(|setDecorFitsSystemWindows\(window,\s*false\)/);
  assert.doesNotMatch(manifest, /Fullscreen|windowFullscreen/);
  for (const theme of themes) {
    assert.match(theme, /android:windowFullscreen">false/);
    assert.doesNotMatch(theme, /android:windowNoTitle|Theme\.NoActionBar\.Fullscreen/);
  }
});

test("keeps Samsung navigation and status bars visible", () => {
  assert.match(activity, /WindowInsetsControllerCompat/);
  assert.match(activity, /show\(WindowInsetsCompat\.Type\.navigationBars\(\)\)/);
  assert.match(activity, /show\(WindowInsetsCompat\.Type\.statusBars\(\)\)/);
  assert.match(activity, /override fun onResume\(\)[\s\S]*?configureSystemBars\(\)/);
  assert.match(activity, /override fun onWindowFocusChanged[\s\S]*?configureSystemBars\(\)/);
  assert.match(activity, /isAppearanceLightNavigationBars = !darkTheme/);
});

test("applies system bar insets to WebView container", () => {
  assert.match(activity, /ViewCompat\.setOnApplyWindowInsetsListener/);
  assert.match(activity, /WindowInsetsCompat\.Type\.systemBars\(\)/);
  assert.match(activity, /target\.setPadding\(bars\.left, bars\.top, bars\.right, bars\.bottom\)/);
});

test("back navigation consumes WebView history before exiting", () => {
  assert.match(activity, /OnBackPressedDispatcher|onBackPressedDispatcher/);
  assert.match(activity, /if \(webView\.canGoBack\(\)\)[\s\S]*?webView\.goBack\(\)/);
  assert.match(activity, /!isHomePage\(currentUri\)[\s\S]*?webView\.loadUrl\(siteUri\.toString\(\)\)/);
  assert.match(activity, /finish\(\)/);
  assert.doesNotMatch(activity, /override fun onBackPressed\(\)/);
});
