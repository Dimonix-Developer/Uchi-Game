# Build Android launcher

Open this folder in Android Studio and let Gradle sync. Build the `app` module to create the Android APK.

The app is portrait-only. Enter the package name of an already-installed game, tap **ИГРАТЬ**, and Uchi Game displays a short launcher splash before opening the game's launch Activity.

This is an early starter. A future version will read the Uchi manifest, show a game library, and use Uchi Splash inside games that integrate the SDK. Android package visibility and store distribution requirements must be reviewed before publishing.
