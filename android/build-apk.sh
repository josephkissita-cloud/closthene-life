#!/bin/sh
# Reconstruit l'APK CLOSTHENE LIFE à partir du jeu (dossier parent).
# Prérequis : Node 18+, JDK 17/21, Android SDK (platforms;android-34, build-tools;34.0.0) — ANDROID_HOME défini.
set -e
cd "$(dirname "$0")"
npm install
rsync -a --delete --exclude .git --exclude download --exclude tools --exclude android --exclude '*.md' ../ www/
npx cap sync android
cd android && ./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk ../../download/closthene-life.apk
echo "APK : download/closthene-life.apk"
