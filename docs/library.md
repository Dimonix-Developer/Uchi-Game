# Uchi Game library

## Windows
The desktop launcher lets the player add a Windows `.exe` through the file picker. The library is saved locally in the current Windows user's LocalAppData folder. Selecting a tile and pressing Play launches the game from its own working directory and closes the launcher.

## Android
The portrait launcher queries installed applications that expose a launch Activity and lists them with their app label and package name. Tapping Play displays the short Uchi launcher splash and opens the selected application. Android does not allow Uchi Game to show a launcher overlay above the launched game.

## Uchi ID and cloud saves
The library has entry points for Uchi ID and Uchi Cloud Saves. Those controls currently explain the pending setup. Actual account login and cloud sync must wait until the Uchi ID provider is chosen and the cloud API is deployed/configured.
