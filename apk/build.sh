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
# Clé de signature : jamais dans le dépôt. Sans elle on s'arrête là, une autre clé empêcherait la mise à jour.
CLE=${TENUE_CLE:-apk/tenue.keystore}
if [ ! -f "$CLE" ] || [ -z "$TENUE_MDP" ]; then cp "$B/b.apk" "$B/TENUE-non-signe.apk"; echo "Pas de clé ou pas de mot de passe (TENUE_CLE, TENUE_MDP) : APK non signé dans apk/build/TENUE-non-signe.apk"; exit 0; fi
apksigner sign --ks "$CLE" --ks-pass env:TENUE_MDP --min-sdk-version 24 --out TENUE.apk "$B/b.apk" 2>&1 | grep -v 'Picked up' || true
apksigner verify --verbose TENUE.apk 2>&1 | grep -v 'Picked up' | head -5; zipalign -c -p 4 TENUE.apk && echo aligné; ls -la TENUE.apk
