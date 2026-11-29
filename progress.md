Original prompt: PROMPT MASTER — CRÉATION DE CLOSTHENE LIFE (Phase 1 : prototype 3D jouable à Massina).

- Phase 1 terminée : monde, joueur, PNJ, moto, chapitre 1 (3 missions), 3 missions secondaires, jobs, téléphone, carte, sauvegarde par code et .json.
- Tests Playwright desktop et mobile (tactile 844x390) : flux complet OK, aucune erreur console.
- À faire : Phase 2 (emplois et progression).
- Phase 2 (message 4) : interface épurée, conduite voiture/moto avec pavé tactile et cockpit, bus et bus scolaire 6h30, famille et amis avec emplois du temps, téléphone (appels, messages, groupe, photos, école, souvenirs, garage), parking d'occasion de Mfilou, GEG Mfilou avec cours.
- Testé au navigateur (Playwright mobile 844x390, rendu logiciel) : conduite voiture de Papa, moto, essai au parking, vue cockpit, bus scolaire complet (montée, trajet, descente au GEG, mission validée), cours, applications du téléphone, repas du soir. Aucune erreur console.
- Non testé sur un vrai téléphone Android. Les anciens tests t4/t5 attendent l'ancien bouton MONTER toujours visible et le joystick pendant la conduite (remplacés volontairement).
- À faire : trains, France, autres quartiers, métier de taxi.
- Phase 3 (message 6) : musique et radio (12 stations de créations originales générées en direct, lecteur dans le téléphone, autoradio, TV, enceintes, radio de Maman, ambiance de la ville, import de ses propres fichiers, liens officiels vers les vrais artistes), paysage uniquement, qualité Bas/Moyen/Élevé/Ultra et résolution adaptative, PWA (manifest, service worker hors ligne, icônes), APK Capacitor (paysage, plein écran immersif), sauvegarde persistante localStorage.
- Testé (Playwright, Chromium mobile 844x390 / 915x412 / 780x360, rendu logiciel) : lecture, pause, suivant, stations, import WAV, autoradio, bouton RADIO, sortie de voiture, TV et atténuation, Ultra (ombres 4096, reflets), sauvegarde locale, écran portrait, chargement hors ligne via service worker. APK construit et vérifié avec aapt2 (com.closthene.life, « CLOSTHENE LIFE »).
- Non testé : sur un vrai téléphone HONOR ni sur émulateur Android (pas d'émulateur disponible ici).
