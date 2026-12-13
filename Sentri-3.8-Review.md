# Sentri 3.8.0 · Release review

Android build 30. APK SHA-256 5b1ae69ea90fe14847ae6e717acbafe4b1a2921ef96b554294a5eea9e84d1350

## Verified

- Signed release assembled, signature and ZIP alignment verified. Certificate matched 3.7.3. Installed as an update and launched on the emulator.
- Eleven automated tests passed, including synthetic remote responses, encrypted storage migration, editing, deletion and tamper rejection.
- A sample medical card remained readable after cold restart. A one-minute Journey Guardian reminder arrived with Sentri in the background and tapping it reopened the check-in screen. Tested with notification and precise alarm access on the emulator. Alerts go to your own phone. Android may delay reminders without [precise alarm access](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms). Recheck active timers after changing permissions.
- Browser checks passed for six home screen languages, infrared hidden on first use, family consent and removal, medical persistence, payment QR import, oversized payment and URL input. Voice guidance depends on installed voices. Some technical and help text remains English.
- The reference hall video returned both known cameras in two consecutive browser runs after reverting a higher threshold that missed one. Recent zoom agreement now expires after six relevant looks. Model weights unchanged.

## What stays private

On Android, AES-256-GCM protects saved evidence photos, notes, scan records, sensor logs, medical card and family circle records. Android Keystore protects the wrapping key. The app decrypts data during use. Anyone who opens the app can read the medical card. Record IDs, filenames, ordinary preferences, SOS settings and contacts, gallery video, temporary sharing copies and exported files are outside this encryption. Uninstalling can make encrypted records unrecoverable. Save any necessary exports securely before uninstalling.

No Sentri cloud account or scan upload is needed. Sharing, SOS, network checks, device services such as speech and location, and gallery sync may communicate outside the phone. This review does not certify complete security or replace an independent audit. See [Android cryptography guidance](https://developer.android.com/privacy-and-security/cryptography).

## Before public release

In Settings → Test infrared, aim a working infrared TV remote at the rear camera from 15 cm in dim light. Follow two release and press cycles. Night vision stays hidden until both pass. The test measures light response and can be fooled by changing visible light. A failed test can also mean a weak or incompatible remote. Repeat on multiple physical phones with different rear cameras. A phone’s remote transmitter alone does not establish camera sensitivity.

Physical infrared, field sensors, live emergency delivery and all language voices remain unverified. Next, test consenting participants’ staged rooms with known camera positions and empty rooms across phones, lighting, distance and motion. Track missed devices, false alarms per minute and time to first alert separately. Keep test scenes separate from training.

## Small public-photo benchmark

The bundled model returned a score of at least 0.50 on 8 of 13 visible-camera photos at full frame and 11 of 13 using the best of full frame and centered 2× and 4× crops. Both approaches flagged 2 of 16 comparison photos. Scores are image-level maxima. They do not establish correct localization, calibrated probabilities or hidden-camera accuracy. This hand-selected set may overlap training images and does not test video tracking. Links point to the source photographs on Unsplash.

| Photo | Visual label | Full | 2× | 4× |
|---|---|---|---|---|
| [1](https://unsplash.com/photos/white-security-camera-B0--kMa8BgU) | Visible camera | 0.002 | 0.001 | 0.018 |
| [2](https://unsplash.com/photos/security-camera-mounted-on-a-post-against-a-white-background-q6YfHqL4TVE) | Visible camera | 0.922 | 0.416 | 0.239 |
| [3](https://unsplash.com/photos/white-surveillance-camera-hanging-on-wall-KNt4zd8HPb0) | Visible camera | 0.869 | 0.747 | 0.035 |
| [4](https://unsplash.com/photos/white-and-black-dome-security-camera-Xm3SPoOvNXs) | Visible camera | 0.002 | 0.937 | 0.575 |
| [5](https://unsplash.com/photos/a-camera-on-a-wall-lx2zvSnVTFo) | Visible camera | 0.713 | 0.031 | 0.086 |
| [6](https://unsplash.com/photos/security-camera-mounted-on-a-white-wall-bf4kN7qk4ng) | Visible camera | 0.826 | 0.000 | 0.000 |
| [7](https://unsplash.com/photos/security-camera-mounted-on-a-white-brick-wall-RWo6JqzzhDU) | Visible camera | 0.012 | 0.292 | 0.027 |
| [8](https://unsplash.com/photos/a-security-camera-mounted-to-the-side-of-a-building-1hUVnQ64-SQ) | Visible camera | 0.798 | 0.915 | 0.000 |
| [9](https://unsplash.com/photos/white-surveillance-camera-yOd-gjE7D68) | Visible camera | 0.826 | 0.874 | 0.022 |
| [10](https://unsplash.com/photos/a-security-camera-mounted-on-a-wall-pDtgBIGa0cM) | Visible camera | 0.490 | 0.690 | 0.001 |
| [11](https://unsplash.com/photos/security-camera-mounted-on-a-white-building-wall-pE4VY7r5bsg) | Visible camera | 0.850 | 0.824 | 0.896 |
| [12](https://unsplash.com/photos/white-security-camera-on-white-wall-sICgZpL1os0) | Visible camera | 0.324 | 0.775 | 0.553 |
| [13](https://unsplash.com/photos/a-security-camera-attached-to-the-side-of-a-building-UN6FJNMYCzo) | Visible camera | 0.693 | 0.069 | 0.012 |
| [14](https://unsplash.com/photos/a-couple-of-lights-hanging-from-a-ceiling-z-d79Y94z6I) | Comparison | 0.098 | 0.001 | 0.000 |
| [15](https://unsplash.com/photos/a-light-hanging-from-a-ceiling-in-a-room-YXnW3OkHwo0) | Comparison | 0.001 | 0.001 | 0.007 |
| [16](https://unsplash.com/photos/a-room-with-two-lamps-hanging-from-the-ceiling-y-pAZZMWKqE) | Comparison | 0.004 | 0.002 | 0.002 |
| [17](https://unsplash.com/photos/a-black-lamp-hanging-from-a-ceiling-in-a-room-t7nqDHP4JOk) | Comparison | 0.006 | 0.015 | 0.000 |
| [18](https://unsplash.com/photos/a-light-hanging-from-a-ceiling-in-a-room-Jj8wgJuaung) | Comparison | 0.551 | 0.002 | 0.001 |
| [19](https://unsplash.com/photos/a-lamp-hanging-from-the-ceiling-in-a-room--Ia9HezoEQ0) | Comparison | 0.011 | 0.007 | 0.001 |
| [20](https://unsplash.com/photos/a-bunch-of-lights-that-are-hanging-from-a-ceiling-LvQAM93RG4Q) | Comparison | 0.006 | 0.485 | 0.000 |
| [21](https://unsplash.com/photos/a-couple-of-lights-hanging-from-a-ceiling-4PXixnlU9nI) | Comparison | 0.001 | 0.003 | 0.001 |
| [22](https://unsplash.com/photos/a-close-up-of-a-clock-on-a-wall-N_J7AtWM3rs) | Comparison | 0.000 | 0.001 | 0.000 |
| [23](https://unsplash.com/photos/a-close-up-of-a-clock-on-a-wall-Jr2vJlYz1sM) | Comparison | 0.001 | 0.000 | 0.001 |
| [24](https://unsplash.com/photos/a-close-up-of-a-wall-with-a-clock-on-it-sFY5lyn0v28) | Comparison | 0.003 | 0.003 | 0.000 |
| [25](https://unsplash.com/photos/a-close-up-of-a-clock-on-a-wall-NS_LClv_XMk) | Comparison | 0.755 | 0.474 | 0.000 |
| [26](https://unsplash.com/photos/a-clock-on-a-wall-9P0YGG89Ka4) | Comparison | 0.001 | 0.007 | 0.000 |
| [27](https://unsplash.com/photos/a-close-up-of-a-wall-with-a-clock-on-it-zSAOhFU1hh4) | Comparison | 0.000 | 0.003 | 0.000 |
| [28](https://unsplash.com/photos/a-clock-on-a-wall-wtbmN2G0r5U) | Comparison | 0.001 | 0.208 | 0.004 |
| [29](https://unsplash.com/photos/a-close-up-of-a-clock-on-a-wall-a3hyF6Kbctw) | Comparison | 0.001 | 0.000 | 0.000 |
