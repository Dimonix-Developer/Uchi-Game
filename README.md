# Uchi Game

Uchi Game is an independent game launcher project for Windows 10/11 and Android.

## Platforms
- Windows: desktop window launcher. When a game starts successfully, the launcher exits.
- Android: portrait-first launcher. It starts an installed game using Android's app launch intent.
- Splash screens: game developers can add a branded splash screen to their own game. On Android, the reliable splash belongs inside the game; a launcher cannot force an overlay above another app.
- Uchi Save: optional save integration. Nothing is synchronized unless the developer enables it and the player gives consent.

## Repository layout
- `launcher/windows`: Windows WPF starter
- `launcher/android`: Android Kotlin starter
- `sdk/manifest`: game manifest schema and example
- `sdk/docs`: integration and safety notes

## Current status
Starter architecture only. This is not yet a production launcher, cloud-save service, or published Android/Windows application.

## Safety and privacy
Uchi Game must never silently inject libraries, modify game executables, or upload arbitrary files. Save paths must be explicitly allowlisted, validated, and approved by the player. Keep credentials and signing keys out of this repository.


## Uchi ID (Chatly ID)
Uchi ID is powered by the existing Chatly ID account in Firebase project `chatly-19613`. Players sign in through the Chatly ID website and approve a short-lived device code. The Windows and Android launchers exchange the one-time authorization for a Firebase ID token; no passwords are entered into Uchi Game.

The device authorization API is in `cloud-api/`. Before sign-in can work, deploy that API and configure `FIREBASE_SERVICE_ACCOUNT_JSON` and `FIREBASE_STORAGE_BUCKET` as private environment variables. The current `uchi-game-cloud.onrender.com` API address in the clients is a placeholder until deployment.
