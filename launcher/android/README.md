# Android launcher starter

This folder contains the Android-specific implementation plan. The Android app is portrait-first and launches installed games through their package name.

The splash screen shown after switching to a game must be implemented by that game (for example, through Uchi Splash in its launch Activity). A launcher app cannot reliably draw over another app.

Next Android milestone: create a Gradle Android application with a portrait Activity, installed-game picker, package launch via PackageManager, and clear handling for games that are not installed.
