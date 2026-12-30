#!/bin/bash
# Construit TENUE.apk avec les outils Android d'Ubuntu (aapt, dx, zipalign, apksigner)
set -e
cd "$(dirname "$0")/.."; R=$PWD; B=$R/apk/build; rm -rf "$B"; mkdir -p "$B/assets/jeu" "$B/cls"
bash dev/dist.sh >/dev/null; cp -r dist/. "$B/assets/jeu/"
J=/usr/lib/android-sdk/platforms/android-23/android.jar
aapt package -f -M apk/AndroidManifest.xml -S apk/res -A "$B/assets" -I $J -0 arsc -0 mp3 -0 woff2 -F "$B/a.apk"
javac -nowarn --release 8 -cp $J -d "$B/cls" $(find apk/src -name '*.java') 2>&1 | grep -vE 'Picked up|warning|^Note' || true
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/cls" 2>&1 | grep -v 'Picked up' || true
(cd "$B" && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 "$B/a.apk" "$B/b.apk"
# clé de signature : à garder pour que les mises à jour s'installent par-dessus
[ -f apk/tenue.keystore ] || keytool -genkeypair -keystore apk/tenue.keystore -storepass tenue-jeu -alias tenue -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=TENUE" 2>/dev/null
apksigner sign --ks apk/tenue.keystore --ks-pass pass:tenue-jeu --min-sdk-version 24 --out TENUE.apk "$B/b.apk" 2>&1 | grep -v 'Picked up' || true
apksigner verify --verbose TENUE.apk 2>&1 | grep -v 'Picked up' | head -5; zipalign -c -p 4 TENUE.apk && echo aligné; ls -la TENUE.apk
