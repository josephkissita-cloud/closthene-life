# CLOSTHENE LIFE — MY REAL LIFE (Phase 3)

Jeu 3D de simulation de vie à la troisième personne, en HTML5, JavaScript et Three.js (r170, inclus dans `lib/`). Le joueur incarne Closthène, un étudiant sans argent qui vit chez ses parents à Massina, à Brazzaville.

## Lancer le jeu
Servez le dossier avec n'importe quel serveur statique, par exemple `python3 -m http.server 8080`, puis ouvrez `http://localhost:8080`. Aucune compilation n'est nécessaire.

## Architecture
```
index.html            Structure HUD, menus, modales, téléphone, carte, importmap Three.js
css/style.css         Interface (desktop et Android, paysage et portrait, safe-areas)
lib/                  three.module.js, Sky.js, BufferGeometryUtils.js
js/main.js            Démarrage, boucle de jeu, objet Game (nouvelle partie, chargement, pause)
js/core/G.js          État global partagé
js/core/input.js      Clavier, souris, joystick virtuel, boutons tactiles, caméra tactile
js/core/audio.js      Sons générés (WebAudio) : pas, moteur, pluie, musique d'ambiance
js/core/state.js      Sauvegarde : autosave de session, code CL1-, export et import .json
js/world/textures.js  Textures procédurales (terre, tôle, briques, wax, etc.)
js/world/batcher.js   Fusion de géométries pour la performance mobile
js/world/world.js     Massina : maison familiale, rues, boutiques, lycée, marché, église, station, terrain
js/world/sky.js       Ciel dynamique, cycle jour/nuit, coucher de soleil, pluie, délestages
js/entities/character.js  Personnages articulés et animés (marche, course, saut, assis, sommeil)
js/entities/player.js     Contrôle du joueur, caméra orbitale, collisions
js/entities/vehicles.js   Moto et voitures conduisibles (direction, frein à main, phares, clignotants, cockpit), trafic PNJ
js/systems/city.js        Bus urbains, bus scolaire de 6h30, avion d'ambiance à l'aéroport
js/systems/social.js      Relations, appels, messages, groupe « Les amis de Massina », sorties, repas en famille
js/systems/school.js      Cours au GEG Mfilou, emploi du temps, questions, notes
js/entities/npcs.js       Famille, voisins, commerçants, passants, policier
js/systems/economy.js     FCFA, objets, boutiques, vêtements, coiffures, transactions
js/systems/life.js        Faim, soif, énergie, hygiène, santé, sommeil, événements aléatoires
js/systems/missions.js    Missions principales et secondaires, balise 3D, GPS
js/systems/dialogues.js   Dialogues à choix
js/systems/jobs.js        Petits boulots : livraison de beignets, lavage de moto, sacs au marché, crédit
js/systems/interact.js    Détection des interactions et invite contextuelle
js/ui/ui.js, phone.js, map.js, menus.js   HUD, téléphone, carte du monde, menus
```

## Contenu jouable
- Chapitre 1 « Ma vie à Massina », en trois missions principales : Réveil à Massina (gagner ses premiers 1 000 FCFA), Retour sur les bancs (inscription à 5 000 FCFA puis un cours) et Le business du crédit.
- Missions secondaires : le pain de Grand-mère Nsona, la chèvre de Papa Malonga, la moto de Junior.
- Besoins vitaux, repas en famille, douche, sommeil, malaise suivi d'un réveil au centre de santé.
- Économie en FCFA avec historique bancaire, boutiques, friperie, coiffeur, pharmacie et nganda.
- Téléphone : banque, missions, carte, SMS, profil, garage, boutique en ligne, sauvegarde et paramètres.

## Commandes
- PC : ZQSD ou WASD pour se déplacer, Maj pour courir, Espace pour sauter, E pour agir, F pour monter ou descendre, souris pour la caméra, P pour le téléphone, H pour le klaxon, V pour changer de vue, C ou double-clic pour replacer la caméra, M pour la carte, I pour l'inventaire, Échap pour la pause.
- Android : joystick à gauche, boutons COURIR, SAUTER, MONTER/DESCENDRE et AGIR à droite, glisser sur l'écran pour tourner la caméra, pincer pour zoomer, double-tap pour replacer la caméra derrière Closthène et bouton VUE pour passer de la vue proche (épaule) à normale ou large.

## Sauvegarde
La partie est sauvegardée automatiquement (toutes les 45 s, à chaque événement important, et quand l'application passe en arrière-plan ou se ferme) dans le stockage local du téléphone (`localStorage`). Le bouton « Continuer » du menu reprend la partie. Dans l'application installée (PWA ou APK) la sauvegarde survit à la fermeture. Si le navigateur bloque le stockage (aperçu intégré), la sauvegarde reste en mémoire de session ; le code CL1-… et le fichier .json (Téléphone > Sauvegarde) servent à transférer une partie.

## Phases suivantes
Phase 2 : emplois et progression. Phase 3 : véhicules et garage. Phase 4 : immobilier. Phase 5 : entreprises. Phase 6 : relations et famille.

## Phase 2 (ajouts)
- Interface épurée : pastille argent/heure/météo, besoins affichés seulement quand ils baissent, objectif repliable, boutons contextuels (MONTER, DESCENDRE) qui n'apparaissent qu'à proximité.
- Conduite : voiture de Papa (prêtée selon la relation), voitures d'occasion du parking de Mfilou (essai gratuit puis achat), moto de Junior. Pavé tactile dédié : ◀ ▶, accélérateur, frein/marche arrière, frein à main, klaxon, phares, clignotants, warning, vue cockpit. Essence, état, chocs, réparation et carburant à la station et au garage.
- Bus : deux lignes Massina – GEG Mfilou – Centre-ville – Aéroport, ticket 150 FCFA, montée et descente aux arrêts. Les jours de semaine, le bus de 6h30 passe à l'arrêt de Massina avec les amis (Emmanuel paie le premier ticket) et les dépose au GEG.
- Famille et amis persistants avec emplois du temps (lever, repas, école, quartier, fête du samedi), repas du soir à table, appels et messages.

## Lieux réels et lieux fictifs
- Noms réels utilisés comme décor approximatif (non reproduits fidèlement) : Brazzaville, Massina, Mfilou, le GEG Mfilou, la tour Nabemba, l'aéroport Maya-Maya.
- Fictifs : toutes les boutiques, le garage, le parking « Auto Occasion Mfilou » et son vendeur, les lignes de bus, les modèles de voitures (génériques, sans marque) et les personnages secondaires.

## Pas encore développé (phases suivantes)
Trains, voyage en France (chapitre 2), autres quartiers de Brazzaville, métier de taxi, examens officiels. Rien de tout cela n'est affiché comme disponible dans le jeu.

## Phase 3 — Musique, radio, paysage, application Android

### Musique et radio (fonctionnel)
- 12 stations : Massina FM (radio congolaise fictive avec animateur à synthèse vocale), Congo Hits, Rumba Éternelle, Afrobeat 242, Amapiano Club, Rap Français, US Rap, Hip-Hop Classique, R&B Love, Gospel Louange, International, Ma musique.
- Les morceaux des stations sont des **créations originales** générées en temps réel par le jeu (WebAudio : basse, guitares, percussions, accords et mélodie selon le style). Les titres et artistes de ces stations sont fictifs et indiqués « Création originale CLOSTHENE LIFE ».
- **Vrais artistes** (Fally Ipupa, Koffi Olomidé, Ferre Gola, Dadju, Gims, Ninho, SDM, Himra, Burna Boy, Wizkid, Davido, Rema, Aya Nakamura, The Weeknd, Drake, Travis Scott) : le jeu n'a aucune licence pour diffuser leurs chansons et n'en contient aucune. L'onglet « Vrais artistes » ouvre leurs pages sur les services officiels (Spotify, YouTube Music, Deezer).
- **Ma musique** : importe tes propres fichiers audio (MP3, M4A, OGG, WAV…), stockés sur l'appareil (IndexedDB) et jouables partout dans le jeu.
- Lecteur (Téléphone > Musique) : pochette, titre, artiste, progression, lecture/pause, précédent/suivant, station précédente/suivante, volume, muet, liste des morceaux, choix de la sortie.
- Voiture : autoradio à l'écran (allumer, station, lecture/pause, morceau suivant, volume −/+, muet, liste) et bouton RADIO du pavé de conduite. Clavier : R radio, N station suivante, +/− volume. Le son est plus fort dans la voiture et se coupe quand on en descend (la station est mémorisée par voiture).
- Maison : télévision (chaîne musicale, écran animé, ou « Regarder une émission »), enceintes Bluetooth du salon et poste radio de Maman dans la cuisine. Le son baisse avec la distance et est étouffé hors de la pièce.
- Ambiance de la ville : musique des nganda, du marché, des boutiques, fête du samedi soir, chorale de l'église le dimanche, radios des taxis qui passent, circulation, klaxons, foule, conversations et vendeurs du marché.

### Paysage uniquement
- Le manifeste et l'APK imposent le paysage ; dans le navigateur, le jeu demande le plein écran et le verrouillage paysage au premier toucher, et un écran « Tourne ton téléphone » remplace le jeu en portrait (la partie se met en pause).
- Interface adaptée au paysage : téléphone horizontal, menu principal sur deux colonnes, autoradio entre le volant et les pédales.

### Graphismes
- Quatre niveaux : Bas, Moyen, Élevé, Ultra (définition, ombres 0/1024/2048/4096, reflets du ciel en Élevé et Ultra, filtrage anisotrope, distance d'affichage de la foule et du brouillard).
- Résolution adaptative : la définition baisse si le jeu descend sous 40 FPS, puis remonte.
- Le style reste une 3D stylisée (low-poly) optimisée pour le téléphone ; ce n'est pas du photoréalisme.

### Installer sur Android (HONOR)
**Application web installable (PWA)** : ouvrir le lien du jeu dans Chrome → menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil »), ou bouton « Installer l'application » du menu. L'icône CLOSTHENE LIFE apparaît, le jeu s'ouvre en plein écran et en paysage. Après le premier chargement, le service worker (`sw.js`) garde tous les fichiers : le jeu fonctionne hors ligne.

**APK** : télécharger `download/closthene-life.apk`, l'ouvrir, autoriser « Installer des applis inconnues » pour Chrome ou Fichiers (Paramètres > Sécurité sur HONOR), puis Installer. L'APK (Capacitor, signé en mode debug) contient tout le jeu : il fonctionne sans connexion, s'ouvre en paysage, plein écran immersif sans barre de navigation, écran toujours allumé.

### Fichiers ajoutés
`manifest.json`, `sw.js` (généré par `tools/build-sw.py` — à relancer après chaque modification), `icons/`, `fonts/` (polices locales pour le hors-ligne), `js/core/platform.js` (plein écran, paysage, installation), `js/systems/music.js`, `js/ui/musicapp.js`, `android/` (projet Capacitor pour reconstruire l'APK : `npx cap sync android && cd android && ./gradlew assembleDebug`).

### Aperçu web et version complète
L'aperçu publié (lien du jeu) interdit le stockage persistant et le plein écran : `tools/build-preview.py` en produit une copie où `js/native/device.js` est remplacé par `device.preview.js` (sauvegarde en mémoire + code CL1). L'APK et une PWA auto-hébergée (GitHub Pages, Netlify…) utilisent la version complète : sauvegarde persistante, musique importée conservée, plein écran.
