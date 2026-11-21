# Noćna straža — install-once Android live shell

The APK is ONLY an Android WebView shell; the full game remains hosted at
https://nocna-straza-v77.stefanstevic1996.workers.dev/

- Installs once, always loads the current HTML via the same Cloudflare URL on a new launch.
- Cache-busts only the new navigation's HTML URL. App remains active when backgrounded.
- Immersive fixed portrait orientation (upravno, no auto-rotate) and touch controls, same multiplayer server as web.
- Microphone permission granted only to verified https://nocna-straza-v77.stefanstevic1996.workers.dev.
- No background APK self-update, no hidden updater, no file tampering.
- Supports deep-link invitation URLs, file pickers, and offline/retry UI.
- Native code changes (permissions, package ID, etc.) still require a new APK.
- **Google Firebase signInWithPopup may be blocked by Google's embedded-browser OAuth policy**.
  Email/password login is supported by the website and is the reliable fallback.
  A fully browser-backed Trusted Web Activity requires server-side Digital Asset Links
  and persistent release signing; do not claim verified TWA until configured.
- This build is a DEBUG-SIGNED direct-install APK. Its debug signature is build-specific.
  No Play Store is required for testing.

Build: `gradle :app:assembleDebug` in `android/`, with JDK 17 / Android SDK 35.
