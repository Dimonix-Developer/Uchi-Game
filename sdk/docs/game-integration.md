# Integrating a game with Uchi Game

Place the manifest and optional integration assets in the game's folder:

```
MyGame/
  Game.exe
  Assets/
  Saves/
  UchiGame/
    uchi.json
    splash.png
```

The launcher reads metadata from `UchiGame/uchi.json`. The exact executable or Android package must be configured for each platform.

## Splash
A splash image in the manifest is only metadata until the game integrates the Uchi Splash SDK. On Windows, a game may show the splash before its main window. On Android, show the splash from the game's own launch Activity before entering gameplay.

## Saves
Save support is opt-in. The developer sets `saves.enabled` to true and lists only the game's actual save folders in `allowedPaths`. The SDK must expose explicit save/restore calls. Do not assume the launcher can understand or safely sync arbitrary game data.

Paths must be relative to the game root. Reject absolute paths, parent traversal (such as `../`), symbolic-link escapes, and paths outside the game's designated save area. Ask the player before enabling cloud sync or restoring data.
