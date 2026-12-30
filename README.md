# TENUE

Jeu mobile de street workout / calisthénie en 3D : statiques, élans, combos et battles devant trois juges. Web (three.js) et APK Android hors ligne, portrait et paysage.

`TENUE.apk` est la dernière version installable (Android 7 ou plus). Tout le reste pour reprendre le projet est dans `CLAUDE.md` et `CAHIER_DES_CHARGES.md`.

## Lancer
```
npm install
npm run dist     # fabrique dist/ (un seul script, tout en local)
npm run voir     # http://localhost:8000
```

## Fabriquer l'APK
Sous Ubuntu : `apt-get install -y aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless` puis `npm run apk`.
Placer la clé d'origine dans `apk/tenue.keystore` avant. Sans elle, le script en crée une nouvelle et Android refuse d'installer la version par-dessus l'ancienne (il faut désinstaller, donc perdre sa partie).

## Refaire les ressources
- Corps et public : `pip install bpy`, puis `python3 build_athlete.py` (`athlete` ou `public` pour n'en refaire qu'un).
- Musiques : `python3 build_musique.py` (numpy, scipy, soundfile, ffmpeg).
- Voix : `pip install piper-tts`, modèles `vits-piper-fr_FR-upmc-medium`, `-siwis-medium` et `-tom-medium` depuis https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models, décompressés dans `assets/voix/fr_FR-<nom>-medium/`, puis `python3 build_voix.py`.

## Crédits
Corps de base MakeHuman (CC0). Voix Piper : UPMC Pierre (CC BY-SA 4.0), SIWIS (CC BY 4.0). Police Barlow (OFL). three.js (MIT). Musiques composées pour le jeu. Lieux, athlètes et adversaires fictifs.
