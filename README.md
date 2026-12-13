# Sentri

Sentri is a personal safety and privacy companion for Android. It helps travellers set check-in reminders, review suspicious payments or messages, and inspect unfamiliar rooms.

Built by **Anshul Nautiyal and Pranav Ajit** for the iQOO Builders Cup Open Innovation track.

- [Project website](https://anshul-real.github.io/sentri-website/)
- [Signed Android APK](https://github.com/ANSHUL-REAL/sentri/releases/tag/v3.8.0)
- [Idea deck](docs/Sentri-Landscape.pdf)
- [Full demo video](https://github.com/ANSHUL-REAL/sentri/releases/download/v3.8.0/Sentri-Return-Ticket-Voiced.mp4)
- [Verification notes](Sentri-3.8-Review.md)

<img alt="Sentri home screen" src="docs/screenshots/home.png" width="194"> <img alt="Journey Guardian" src="docs/screenshots/journey.png" width="194"> <img alt="UPI QR preview" src="docs/screenshots/upi.png" width="194">

## What it does

- Journey Guardian sets a local check-in reminder. Family Circle helps you draft a message for a contact you choose. Fake Call schedules a simulated incoming call. SOS offers calling, a siren and optional location sharing.
- Local checks look for warning signs in URLs, messages and APKs. The UPI QR preview shows any payment ID and amount encoded in the QR.
- A camera model tracks possible camera shapes across multiple views. Optical reflections, nearby radios and magnetic readings give users additional clues. Results depend on the phone and environment.
- Android encrypts saved scan records, evidence photos, medical cards and Family Circle entries. Core checks need no Sentri cloud account.
- Voice guidance supports Hindi, Marathi, Tamil, Telugu, Bengali and English with compatible voices installed.

## Build the Android app

Use Node.js 22 or later, JDK 21 and Android SDK Platform 36. The native app targets Android 7.0 and later.

```powershell
node --test tests/*.test.js
Set-Location android-app
npm ci
npm run sync
Set-Location android
.\gradlew.bat assembleDebug
```

On macOS or Linux, run `./gradlew assembleDebug` for the last step. The debug APK is written to `android-app/android/app/build/outputs/apk/debug/`. The v3.8.0 release hosts the separately signed submission build.

The root HTML, CSS, JavaScript, local models and reference media are packaged by Capacitor. See the model metadata under `models/` and the notices under `vendor/` for upstream components. The release notes describe which features were tested in the browser or on an Android emulator.
