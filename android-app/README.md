# Study Hub for Android (APK)

A small Android app that opens Study Hub (https://methasit-p.github.io/studying/hub/) full screen,
with its own icon. Because it loads the live site, website updates show up in the app right away;
a new APK is only needed when files in this folder change.

## Get the APK

- **Latest build**: https://github.com/methasit-p/studying/releases/download/android-latest/study-hub.apk
  (published by the `Android APK` workflow on every push to `main` that touches this folder).
- **Any build**: GitHub > Actions > Android APK > a run > Artifacts > `study-hub-apk`.
- **Build again by hand**: Actions > Android APK > Run workflow.

## Install on the phone

1. Open the APK link on the phone and download it.
2. Tap the downloaded file. If Android asks, allow your browser or Files app to "install unknown apps".
3. Open Study Hub, paste the web app URL and access key once (the same as in the browser).

## Notes

- `debug.keystore` signs every build with the same key, so new APKs install over old ones and keep your
  login. It is Android's standard debug key (password `android`), fine for personal installs; it is not for
  publishing on Google Play.
- `res/` holds the app icon and splash screen; they are copied over Capacitor's defaults during the build.
- `capacitor.config.json` sets the app id (`io.github.methasitp.studyhub`) and the site it opens.
