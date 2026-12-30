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
