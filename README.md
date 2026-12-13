# Sentri

**A personal safety and privacy companion for Android.** Sentri helps travellers set a check-in reminder, review a suspicious message or payment, and take a second look around an unfamiliar room.

Built by **Anshul Nautiyal and Pranav Ajit** for the iQOO Builders Cup Open Innovation track.

**Status · Early Android prototype.** The signed build can be installed and explored. We’re sharing it for feedback while we test reliability across phones and real-world conditions.

| Resource | Link |
| --- | --- |
| Product site and captioned demo | [Visit Sentri](https://anshul-real.github.io/sentri-website/) |
| Signed Android prototype | [Download Sentri 3.8.1](https://github.com/ANSHUL-REAL/sentri/releases/download/v3.8.1/Sentri-3.8.1.apk) |
| Submission deck | [Read the idea deck](docs/Sentri-Landscape.pdf) |
| Findings and verification | [Read the release review and photo benchmark](Sentri-3.8-Review.md) |
| Feedback | [Report a bug or share a finding](https://github.com/ANSHUL-REAL/sentri/issues/new) |
| Website source | [Sentri website repository](https://github.com/ANSHUL-REAL/sentri-website) |

<p>
<img alt="Sentri home screen" src="docs/screenshots/home.png" width="181">
<img alt="Journey Guardian" src="docs/screenshots/journey.png" width="181">
<img alt="UPI QR preview" src="docs/screenshots/upi.png" width="181">
</p>

## What you can do

- **Check in.** Set a local Journey Guardian reminder and draft a message to a trusted contact. Open SOS if you choose to call, share location or sound an alarm.
- **Review a digital request.** Preview the payment ID and amount in a UPI QR, look for common warning signs in messages and links, or inspect APK permissions.
- **Scan a room.** Review camera-like shapes identified across multiple frames and inspect nearby Wi-Fi, Bluetooth or magnetic signals where the hardware permits.
- **Keep records locally.** Sentri encrypts stored scan evidence, medical cards and Family Circle records on Android. Core checks run without a Sentri account.

## What we found

- All 11 automated tests passed. The signed 3.8.1 APK installed and launched on an Android emulator.
- In a 29-photo benchmark, the model flagged 8 of 13 images with visible cameras using the full frame. With closer crops it flagged 11 of 13. Both approaches also flagged 2 of 16 comparison images.
- In emulator checks on 3.8.0, a sample medical card reopened after an app restart and a background check-in reminder arrived.

The photo benchmark covers visible cameras in still images. The room scan can miss a camera or flag an ordinary object. [Read the test methods, individual photo results and remaining checks.](Sentri-3.8-Review.md)

## Known limitations and next tests

- **Room scan.** Test in staged rooms with known camera positions and common reflections. Night vision depends on the rear camera passing an infrared compatibility check.
- **Reminders and SOS.** Check background reminders under different Android permission and battery settings. Test live emergency delivery on physical phones. Journey Guardian alerts the user’s phone, and contacting someone is a separate action.
- **Language support.** Voice guidance depends on the voices installed on the phone. Some technical and help text remains in English.

### iQOO 16 validation plan

Use the finals handset to compare the current camera model with a quantized build on the same clips, tune the frame sampling rate, and test camera and motion guidance across bright and dim rooms. Measure time to first result, false alerts, missed objects, memory, battery use and surface temperature during longer scans. Current test findings are documented separately from these planned measurements.

## Report a bug or share a finding

Include your Sentri version, phone model, Android version, the feature you used, the steps to reproduce the issue, and what you expected versus what happened. For room scans, note the lighting, distance, and what the object turned out to be if you could verify it. Use sample data or remove identifying details from screenshots. [Open a GitHub issue.](https://github.com/ANSHUL-REAL/sentri/issues/new)

## Build and test

Use Node.js 22 or later, JDK 21 and Android SDK Platform 36.

```powershell
node --test tests/*.test.js
Set-Location android-app
npm ci
npm run sync
Set-Location android
.\gradlew.bat assembleDebug
```

On macOS or Linux, use `./gradlew assembleDebug` for the last step. The debug APK is written to `android-app/android/app/build/outputs/apk/debug/`.

Capacitor packages the root web app and bundled assets. See the model metadata under `models/` and upstream notices under `vendor/`. Language availability depends on installed Android voices.

## Project credits

Team Ragnarok is Anshul Nautiyal and Pranav Ajit. Project work spans the Android prototype, personal and digital safety tools, on-device vision and privacy features, multilingual guidance, test coverage, website and launch materials.

- [Main launch film](https://github.com/ANSHUL-REAL/sentri/releases/download/v3.8.0/Sentri-Launch-Final-Master.mp4)
- [Short product demo](https://github.com/ANSHUL-REAL/sentri/releases/download/v3.8.0/Sentri-Demo-Earth-to-Train.mp4)
