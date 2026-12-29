# Echo

## Install on Android

[Download echo-journal.apk](https://github.com/abderrahmane-mokli/echo-journal/raw/main/echo-journal.apk)

Open the link on your Android phone, download the APK, then tap it to install.

An offline-first, deterministic Socratic journal for web and Android. Echo uses local keyword, length and phrase rules to choose follow-up questions. It makes no AI or backend calls.

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production web build installs an offline service worker on HTTPS or localhost after the first successful visit. Serve the contents of `dist` from a static host. The development server is for development only.

## Android

Install JDK 21 and the Android SDK with platform 36 and build tools 36.0.0. Set the Android SDK location in Android Studio or through `ANDROID_HOME`.

```sh
npm run android
cd android
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug`. The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. The Capacitor sync step copies the web build into the Android project.

## GitHub releases

Pushing to `main` runs the tests, builds the web app, syncs Android and assembles a debug-signed APK. The workflow uploads an artifact and creates a release named `build-<run number>` with `echo-journal.apk`. It can also be run manually on `main`. Repository Actions and release-writing permissions must be enabled.

Debug builds are intended for testing. Production distribution needs a persistent release signing key and a release build configuration. Debug keys may differ between CI runs, so Android may require uninstalling an older debug build before installing a new one.

## Journal data

Drafts, entries and prompt history live in the device's local storage. Finish a reflection to compile its core thought, detected pillars and emotion tags. Settings exports JSON or readable Markdown with an embedded backup. Import merges entries by ID and preserves the current draft. Android exports use the system share sheet.

Local storage is not encrypted by Echo. Clearing browser or app data can erase the journal. Export backups regularly. The prompt library is finite, so once every template in a category has been used within 14 days, the engine reuses the least recently used template.
