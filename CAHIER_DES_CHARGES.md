# TENUE : cahier des charges (version jouable)

## Le prompt de départ
Faire un jeu mobile vertical de calisthénie pour un pratiquant qui connaît la discipline. On compose son passage, on tient ses statiques, on enchaîne sans toucher le sol et on affronte un adversaire devant des juges. Les figures doivent être justes (placement, progressions, transitions physiquement possibles), l'image soignée, sans formes en blocs. Rien n'est livré tant que tout n'est pas jouable de bout en bout et vérifié.

## Boucle de jeu
1. Composer son passage (jusqu'à 8 figures par agrès), ou improviser l'ordre en direct.
2. L'exécuter en 45 s, puis regarder l'adversaire faire le sien.
3. Trois juges votent : statique, force et combos, exécution. Égalité : passage décisif.
4. S'entraîner : 6 s propres cumulées débloquent la figure suivante.

## Gestes
- Statique : le pouce gauche-droite tient l'aiguille au centre. Validée à 2 s, elle rapporte encore jusqu'à 5 s.
- Au doigt : haut ou bas, le corps suit (press, descente en 90°, push-up, pull-up). Il suit à la vitesse de sa force.
- Raté : retour à l'appui, combo perdu.

## Endurance
- L'énergie se dépense pendant l'effort et revient en soufflant.
- La réserve (partie hachurée) baisse et plafonne l'énergie. Elle ne revient qu'en partie entre les passages et entre les tours.
- Fatigué : jambes qui tombent, coudes et genoux qui plient, tremblements, montée plus lente, note de forme en baisse.

## Figures
- Barre, parallettes, sol, anneaux. Liste exacte dans `site/figures.js`. Pas de drapeau, pas de tractions ordinaires.
- Transitions notées, avec bonus si elles sont faites au doigt.
- Les mains ne se replacent qu'à un appui sûr, une après l'autre.

## Contenu
- Carrière : 4 compétitions, 3 adversaires chacune, tous fictifs. Histoire : reprise après une blessure à l'épaule.
- Duel libre, entraînement, réglage de l'athlète (force, endurance, équilibre, couleurs).

## Image et mouvement
- Athlète 3D riggé (base MakeHuman CC0, préparé dans Blender), textures de peau et de tissu, muscles qui se contractent.
- Animations image par image retravaillées : élan, amorti, tremblement, respiration. Aucune jambe ou main à travers la barre.
- Lieux avec heure du jour, public qui réagit, ralenti sur la figure décisive.

## Son
Grincement de la barre, souffle, magnésie, foule qui monte pendant la tenue, speaker, musique originale.

## Qualité avant livraison
- Chaque figure et chaque transition contrôlées sous trois angles.
- Partie complète jouée de bout en bout, test sur un vrai téléphone, 60 images/s visées.
- Sauvegarde, pause, tutoriel, réglages du son.
- Aucun achat ni publicité sans accord.

## Version 2 : la vraie compétition
- Contest à seize engagés : qualifications (les huit meilleurs scores passent), quart, demi, finale. Défaite : deux jours d'entraînement, puis repêchage.
- Passages de 45 s sur plusieurs agrès, l'athlète marche de l'un à l'autre.
- Élans à lâcher et rattraper au bon moment (360, 720, grand tour, saltos), sorties.
- Entre les contests, une séance par jour : force, endurance, technique ou repos. Les qualités montent avec le travail fait.
- Expérience, niveaux, style à débloquer, objectifs du jour, trophées, records de tenue.
- Speaker, foule qui suit l'athlète des yeux, participants, juges, trois musiques de battle, confettis.
- Portrait et paysage, rotation en pleine partie. APK hors ligne (`apk/build.sh`, clé `tenue.keystore` à garder hors du dépôt).

## Version 3 : comme en vrai
**Le prompt.** Un pratiquant regarde dix secondes et dit « c'est exactement ça ». Tout ce qui est montré (posture, nom, difficulté, combo, règle, agrès) s'appuie sur `docs/REFERENCES.md`, qui sépare le sourcé de l'estimé. Rien n'est inventé en silence. Personnages fictifs, aucun vrai nom ni visage.

1. **Figures.** Inclinaisons calculées avec les vraies masses du corps. Manna, maltese, victorian, SAT, croix refaites. Ajouts : front lever touch, SAT back lever, reverse planche, hefesto, japanese handstand.
2. **Dynamiques.** Swing 360 et 720 au balancier arrière, 540 et 900 au balancier avant, shrimp flip, geinger, frontflip regrab, alley-oop, frisbee, grands tours, flyaway et sorties vrillées. Elles s'enchaînent sans arrêt : la reprise relance le balancier.
3. **Corps vivant.** Omoplates, doigts, tête, souffle, muscles contractés selon la figure, visage à l'effort, fatigue lisible (tremblement, bassin, coudes, jambes).
4. **Athlètes.** Un modèle par athlète fait dans Blender : morphologie, visage, peau, cheveux, vêtements amples, chaussures.
5. **Agrès et lieux.** Barre à 2,40 m et 33 mm qui fléchit, parallettes basses, bois, sangles, magnésie, usure, matières photo libres de droits.
6. **Compétition.** Qualification seul, puis battle en deux passages alternés. Cinq juges, cinq catégories (statiques, dynamiques, force dynamique, combos sur 10, créativité sur 5), points partagés en battle. Figure répétée : ne compte plus. Raté : zéro, combo cassé. Arrêt net en fin de série.
7. **Progression.** Difficultés et ordre calés sur le barème officiel 2026. Ancienne sauvegarde relue sans perte.
8. **Écran.** Rien ne cache l'athlète. Portrait et paysage. Qualité qui s'ajuste seule pour tenir 60 images/s.
9. **Son.** Chaque bruit suit le geste : barre, anneaux, souffle, magnésie, réception, foule, speaker.

## Vérifié
- Toutes les transitions possibles entre figures d'un même agrès (audit automatique) ; dernier défaut corrigé.
- Parcours complets joués par un robot dans Chromium, dans les deux orientations, avec les fichiers de l'APK.

## Reste à faire
1. Installer l'APK sur un vrai téléphone : fluidité, prise en main, son.
2. Régler la difficulté après de vraies parties humaines.
