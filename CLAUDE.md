# Reprise du projet TENUE

Lire aussi `CAHIER_DES_CHARGES.md`. Le développeur pratique la calisthénie : une posture ou un nom faux se voit tout de suite.

## Demande en cours
« Améliore le jeu, la qualité et le réalisme, prends en compte la vraie calisthénie avec les athlètes de référence, fais énormément de recherches, il faut que ce soit réel. »
Recherches terminées : `docs/REFERENCES.md` (fiche de chaque figure, règlements, dimensions, liste des écarts et leur statut). Le plan est dans `CAHIER_DES_CHARGES.md`, « Version 3 ».
Ne rien ajouter au jeu qui ne soit pas dans `docs/REFERENCES.md`, ou l'y ajouter d'abord en disant si c'est sourcé ou estimé.

Références citées : Valentin Otz, Leevan Rolé, Iliesse Belasri. S'inspirer du style et du niveau. Les personnages du jeu restent fictifs : pas de nom ni de visage réel.

## Règles du développeur
- L'appeler « le développeur ». Français, tutoiement, direct, sans formules creuses.
- Pas de drapeau humain. Pas de tractions ni pompes ordinaires : les répétitions se font en planche, en front lever, etc.
- Ultra fluide, mains fixes sur la barre, corps humain respecté, rien ne traverse la barre ou le sol.
- Design ni cubique ni générique. Ne rien livrer d'incomplet : jouer, regarder, corriger.
- Jamais d'argent : aucun achat, crédit ou abonnement.
- Finir par un récap court : fait, décidé à sa place et pourquoi, à valider.

## Architecture (`site/`)
- `rig.js` : moteur de mouvement. Une pose est une liste d'angles ; mains fixées à la prise, IK à deux os, équilibre du centre de masse, courbes `Track`.
- `figures.js` : agrès (`APPS`), 119 figures (`FIGS`), transitions (`MOVES`, `VIA`, `route`), élans (`DYN`), marche (`gait`).
- `athlete.js` : shader de peau, apparence, états (hold, move, dyn, walk, idle).
- `round.js` : un passage (équilibre, énergie, score, IA). `data.js` : adversaires, contests, progression.
- `world.js` : lieux, public, lumières, particules. `audio.js` : sons, speaker, musique.
- `main.js` : écrans, caméra, commandes, sauvegarde (`localStorage`, clé `tenue1`).
- `lab.html` et `view.html` : pages de contrôle, jamais livrées.

Repères : y vers le haut, l'athlète regarde vers +z. `th` : 0 suspendu, -180 au-dessus. `tp` (tronc) : 0 suspendu, -90 front lever, -270 back lever, +90 planche, +180 handstand.

## Contrôler (Playwright et Chromium nécessaires)
- `node dev/tour.js <scénario> <p|l>` : joue le jeu, captures dans `shots/`. Scénarios : neuf, menus, menus2, jeu, seances, debut, qualif, match, finale, lieux, tuto, son, natif. `DIST=1` devant teste les fichiers livrés.
- `node dev/cal.js noa,milo bar,para 4` : score réel des adversaires (à relancer si la note change ; `qScore` dans `main.js` en dépend).
- `bash dev/audit.sh 40 70 "0 1 2 3"` : lots 0 à 3 sur 40 de toutes les transitions (hauteur au sol, vitesse).
- `node dev/feuille.js "nom fl,pl+hs side+front+three"` : une planche de figures sous plusieurs angles, `shots/<nom>.jpg` (titre rouge si le corps traverse la barre ou le sol).
- `node dev/world.js "parc:fl:side:1"` : une figure dans un lieu. `python3 dev/planche.py sortie 700 image1 image2` : planche-contact.

## Clé Android
`apk/tenue.keystore` n’est pas dans le dépôt : le développeur l’a reçue à part. La lui demander avant de refaire un APK. `apk/build.sh` signe avec `TENUE_CLE` (chemin) et `TENUE_MDP` (mot de passe) ; sans eux il sort un APK non signé. Jamais de mot de passe dans le dépôt : il est public.

## Pas encore vérifié
APK jamais installé sur un vrai téléphone, fluidité inconnue, son jamais écouté, difficulté réglée avec un robot.

## Où on en est (30 décembre, à reprendre ici)
Fait et poussé : moteur d'élans (`site/elans.js`), nouvelles figures, note en cinq catégories et cinq juges, difficulté réglée avec `bash dev/sims.sh 3 .6`, contrôle des tenues `bash dev/statiques.sh`, enchaînement en images `node dev/combo.js`.
En cours, pas encore branché au jeu : les nouveaux corps, dossier `atelier/`.
- `base.py` lit le corps MakeHuman (CC0) et ajuste les pièces `.mhclo`. `morpho.py` : 15 morphologies et visages, 6 déformations (effort, clignement, souffle, joie, inspiration, muscles contractés). `tissus.py` : short, jogging, tee-shirt et débardeur simulés dans Blender (`pip install bpy`) ; il tourne, mais le résultat n'a pas encore été regardé.
- `SOURCES` = dossier contenant `targets.npz` (cibles MakeHuman) et `packs/` (paquets CC0 de files.makehumancommunity.org : makehuman_system_assets, skins02). Ils ne sont pas dans le dépôt, il faut les retélécharger.
- Retenus : chaussures shoes05 et shoes06, cheveux short01, short04 et afro01, peaux young_caucasian_male et young_african_male, relief `skin_male_african_middleage_NRM`. Ne pas prendre les pièces marquées AGPL dans leur `.mhclo`.
- Suite prévue : un fichier binaire (topologie partagée, positions et articulations par athlète), un module qui monte le corps dans le jeu, une nouvelle peau, puis public et juges avec les mêmes pièces.
Reste ensuite : lieux et agrès, barre qui fléchit, textes qui se chevauchent en jeu, speaker, sons, test de migration d'une ancienne sauvegarde, contrôle final complet, statuts des écarts dans `docs/REFERENCES.md`, APK (augmenter versionCode, demander la clé).
L'APK du dépôt est toujours l'ancienne 2.0. Le manifeste est passé en 2.5 (versionCode 3) : il reste à lancer `apk/build.sh` avec la clé. Contrôlé sur les fichiers livrés : partie, duel, menus, reprise d'une sauvegarde v2. Pas refait : carrière complète, tous les lieux.
