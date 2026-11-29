# CLOSTHÈNE LIFE — MY REAL LIFE (Phase 2)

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
La partie est sauvegardée automatiquement en mémoire de session (toutes les 45 s et à chaque événement important). Pour la conserver d'une visite à l'autre, utilisez Téléphone > Sauvegarde pour copier un code ou télécharger un fichier .json, puis Continuer > Charger. Le stockage localStorage n'est pas utilisé, car il est bloqué dans l'environnement de publication. On pourra l'activer facilement en auto-hébergement, dans `js/core/state.js`.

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
