# Reprise du projet TENUE

Lire aussi `CAHIER_DES_CHARGES.md`. Le développeur pratique la calisthénie : une posture ou un nom faux se voit tout de suite.

## Demande en cours
« Améliore le jeu, la qualité et le réalisme, prends en compte la vraie calisthénie avec les athlètes de référence, fais énormément de recherches, il faut que ce soit réel. »
Les recherches ont commencé, aucune modification du jeu n'a encore été faite pour cette demande.

Références citées : Valentin Otz, Leevan Rolé, Iliesse Belasri. S'inspirer du style et du niveau. Les personnages du jeu restent fictifs : pas de nom ni de visage réel.

### À lire (trouvé, pas encore lu en entier)
- Règlement 2026 de Street Workout Austria (V2.1) : https://www.streetworkoutaustria.at/en/registration?file=files/swa/downloads/2026/REGULATIONS+V.2.1+-+SWA+Calisthenics+Championships+2026.pdf&cid=1151
- Manuel de jugement : https://static1.squarespace.com/static/6531a235e2a9f00e29fbc3cd/t/656b2159457b0973bc4a353c/1701519705836/Judging+handbook+.pdf
- https://calisthenics-cup.com/freestyle-calisthenics-rules/
- https://www.barmonkeycalisthenics.com/freestyle-rules-and-regulations
- https://www.kallos-sthenos.com/en/blog/how-calisthenics-competitions-are-judged
- Biomécanique de la planche : https://pmc.ncbi.nlm.nih.gov/articles/PMC10376746 et https://pmc.ncbi.nlm.nih.gov/articles/PMC6284439
- One arm front lever (Belasri et Astegiano) : https://pdfcoffee.com/team-otz-one-arm-front-lever-book-2-pdf-free.html

Extraits de résultats de recherche, à confirmer dans les textes : quatre juges sur certains contests (statique, power moves, dynamique, combos) ; un combo compte à partir de trois éléments enchaînés ; une dynamique répétée dans le même passage perd 40 % ; les tours et demi-tours de barre comptent comme transitions. Rien trouvé d'exploitable sur Valentin Otz ; recherche sur Leevan Rolé non terminée.

### Pistes d'écart avec le réel
- Jugement : aujourd'hui trois juges et trois critères (statique, force et combos, exécution). Comparer aux règlements.
- Angles, inclinaison des bras, protraction et bassin de chaque figure : comparer à des sources, dans `site/figures.js`.
- Dynamiques manquantes à vérifier : 540, shrimp flip, geinger.
- Visages et corps : une seule base pour tous les athlètes, seuls l'apparence et les couleurs changent.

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
- `node dev/world.js "parc:fl:side:1"` : une figure dans un lieu. `python3 dev/planche.py sortie 700 image1 image2` : planche-contact.

## Clé Android
`apk/tenue.keystore` n’est pas dans le dépôt : le développeur l’a reçue à part. La lui demander avant de refaire un APK.

## Pas encore vérifié
APK jamais installé sur un vrai téléphone, fluidité inconnue, son jamais écouté, difficulté réglée avec un robot.
