# Uchi Game architecture

## Windows flow
1. The user opens Uchi Game in a normal desktop window.
2. The launcher reads the selected game's `UchiGame/uchi.json` manifest.
3. The user presses Play.
4. The launcher starts the configured executable with its configured working directory.
5. If process creation succeeds, the launcher closes. If it fails, it remains open and displays an error.

## Android flow
1. The launcher uses a portrait-first screen.
2. The user selects an installed game.
3. The launcher opens the game's Android launch activity through the package manager.
4. The game displays its own splash screen and then its own game screen.

Android does not let a normal launcher reliably place a splash screen over another app after switching to it. For a branded transition, integrate Uchi Splash into the game itself.

## Optional cloud saves
- Disabled by default.
- Developer explicitly enables save support and lists relative save paths.
- Player must consent before the first upload or restore.
- Only allowlisted files are eligible.
- Restore creates a local backup first.
- No arbitrary directory scanning, hidden uploads, or executable injection.

## Components
- Uchi Game Launcher: Windows and Android frontends.
- Uchi Splash: optional in-game startup screen integration.
- Uchi Save SDK: developer-facing save/restore interface.
- Uchi Cloud: future authenticated storage API.
- Uchi Developer Center: future manifest and release management.
- Uchi ID: authentication provider to be selected and integrated in a later milestone.

## Milestones
1. Cross-platform launcher skeleton and manifest.
2. Windows game launch and Android package launch.
3. Developer splash integration samples.
4. Save SDK interface and local-only test implementation.
5. Authenticated cloud storage, consent UX, quotas, deletion and recovery.
