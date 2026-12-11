# MW4 Clan Hub

A small website and Android app for our Modern Warfare 4 clan: ranked maps (callouts, key locations) and meta guns. All content lives in two JSON files, so anyone on the team can update it with a pull request.

Not affiliated with Activision. Call of Duty is a trademark of Activision Publishing, Inc.

## Edit the content

| File | What it holds |
|---|---|
| `www/data/site.json` | Clan name |
| `www/data/maps.json` | Maps, modes, callouts, key locations, tips (see `_example`) |
| `www/data/guns.json` | Guns, class, tier (S/A/B), attachments (see `_example`) |

Callouts and attachment builds start empty on purpose: the clan knows the names it actually calls, so fill those in. To add a map image, put it in `www/img/` and set `"image": "img/your-map.jpg"`.

## Run the website locally

```bash
npm install
npm run dev
```

## Get the Android app to the team

**Easiest: let GitHub build it.**
1. Push to `main`. The *Build Android APK* workflow runs (Actions tab).
2. Download `app-debug.apk` from the run's artifacts, or tag a release (`git tag v0.1.0 && git push --tags`) and it's attached to the Release page.
3. Teammates open the APK on their phone and allow "install from unknown sources". The debug APK is signed with a debug key, which is fine for sideloading inside a clan.

**Build locally** (needs Android Studio and JDK 21):
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android      # then Run in Android Studio
```
Run `npx cap sync android` again after changing anything in `www/`.

## Website hosting
Enable *Settings > Pages > Source: GitHub Actions*. The *Deploy website* workflow publishes `www/` on every change.

## Before you ship
- Change `appId` in `capacitor.config.json` (e.g. `com.yourclan.mw4hub`) before the first install; changing it later makes Android treat it as a different app.
- Update `clanName` in `site.json`.
