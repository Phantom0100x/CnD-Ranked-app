# CnD Ranked — MW Maps & Callouts Companion App

A local Android companion application and web guide for Modern Warfare ranked play:
- **Interactive Modern Warfare Maps**: Sub Base, Skidrow, Karachi, Terminal, Invasion, Rio, Vista, Lithium, Reactor U92, Rooftops, Munition, Lotus, Coal, 630 Park.
- **Hardpoint Rotations (P1 - P5)**: Interactive map pins for each hill with exact locations, hold strategies, setup angles, and rotation timing advice.
- **Callouts & S&D Bomb Sites**: Complete callout lists and tactical bomb site overlays.
- **Meta Guns**: Class builds & tier lists for competitive play.

---

## 📱 How to Build & Sideload the Local Android App

### Method 1: Open and Build in Android Studio
1. Open **Android Studio**.
2. Click **Open** and select the project folder (or the `android/` subfolder).
3. Android Studio will automatically perform a Gradle Sync.
4. Connect your Android phone via USB (with **USB Debugging** enabled in Developer Options) or start an Android Emulator.
5. Click the green **Run** button (or press `Shift + F10`) to build and launch the app directly on your device.

---

### Method 2: Build the Sideloadable `.apk` via Command Line (Gradle)
If you want to create an `.apk` file to copy to your mobile device:

```bash
# Navigate to the android directory
cd android

# Build debug APK
./gradlew assembleDebug
```

The compiled sideloadable APK file will be located at:
`android/app/build/outputs/apk/debug/app-debug.apk`

#### Installing (Sideloading) on Android Mobile:
1. Transfer `app-debug.apk` to your Android phone (via USB, Discord, Drive, or AirDrop/Nearby Share).
2. Open the `.apk` file on your phone using any File Manager.
3. Allow **Install from unknown sources** if prompted by Android.
4. Tap **Install** and open **CnD Ranked**.

---

## 💻 Web Development / Local Browser Test
To test in a local browser:

```bash
# Serve www directory
npm run dev
# or open www/index.html in any modern web browser
```

---

## 📁 Project Structure

```
├── android/                   # Android Native Studio Project
│   ├── app/build.gradle.kts   # App build configuration & dependencies
│   └── app/src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/cndranked/app/MainActivity.kt  # Native Activity & Back Button
│       └── assets/public/     # Bundled local offline web app & map data
├── www/                       # Web Source Assets
│   ├── index.html             # App layout
│   ├── style.css              # Dark tactical mobile UI styles
│   ├── app.js                 # Interactive map visualizer & logic
│   └── data/
│       ├── maps.json          # All MW maps, callouts, and hardpoints (P1-P5)
│       ├── guns.json          # Meta weapon builds
│       └── site.json          # App title & subtitle metadata
└── capacitor.config.json      # Capacitor configuration
```

---

## 🎯 How to Add or Edit Maps & Callouts
All map data is stored locally in `www/data/maps.json` (and mirrored in `android/app/src/main/assets/public/data/maps.json`). You can update callout names, add new hardpoint locations, or adjust rotation tips at any time.

*Not affiliated with Activision. Call of Duty is a trademark of Activision Publishing, Inc.*
