// Population de Massina : PNJ nommés (famille, voisins, commerçants…), passants, élèves, enfants, groupes.
import * as THREE from 'three';
import { G, clamp, lerp, angleLerp, rand, randi, pick } from '../core/G.js';
import { Character } from './character.js';
import { buildMoto } from './vehicles.js';
import { resolveCircle } from '../world/world.js';

export const ROSTER = [
  // la famille (maison de Massina)
  { id: 'maman', name: 'Maman Hélène', role: 'Ta mère', spot: 'maman', family: true, app: { skin: 3, dress: true, topColor: '#d0582a', hair: 'tresses', hat: '#e0a020' } },
  { id: 'papa', name: 'Papa Clotaire', role: 'Ton père', spot: 'papa', family: true, app: { skin: 4, hair: 'rase', beard: 'courte', hairColor: 5, topColor: '#e8e2d6', pants: '#4a3a2a', shoes: '#3a2a1a' } },
  { id: 'clorene', name: 'Clorene', role: 'Ta grande sœur (étudiante)', spot: 'cloreneSalon', family: true, app: { skin: 3, dress: true, topColor: '#2aa0a0', hair: 'tresses', hairColor: 1, scale: 0.97, watch: true } },
  { id: 'grace', name: 'Malachie', role: 'Ta petite sœur', spot: 'grace', family: true, app: { skin: 3, dress: true, topColor: '#3a7ad0', hair: 'tresses', scale: 0.8 } },
  // commerçants et habitants
  { id: 'ngudi', name: 'Mama Ngudi', role: 'Vendeuse de beignets', spot: 'ngudi', app: { skin: 4, dress: true, topColor: '#e05a2a', hair: 'tresses', hat: '#2a7ad0' } },
  { id: 'mado', name: 'Ya Mado', role: 'Boutique « Chez Ya Mado »', spot: 'boutiqueVendor', app: { skin: 2, dress: true, topColor: '#2a8a5a', hair: 'tresses' } },
  { id: 'tonton', name: 'Tonton Mbemba', role: 'Mécanicien', spot: 'tonton', app: { skin: 5, hair: 'rase', beard: 'bouc', topColor: '#34507a', pants: '#34507a', shoes: '#2a1a10' } },
  { id: 'chancelvie', name: 'Ya Chancelvie', role: 'Friperie « La Sape »', spot: 'friperieVendor', app: { skin: 3, topColor: '#8a2ad0', pants: '#f2f2f2', hair: 'court', hat: '#c03030', glasses: true } },
  { id: 'serge', name: 'Ya Serge', role: 'Coiffeur', spot: 'coiffeurVendor', app: { skin: 4, topColor: '#f2f2f2', hair: 'rase', beard: 'courte' } },
  { id: 'fiston', name: 'Ya Fiston', role: 'Patron du nganda', spot: 'ngandaVendor', app: { skin: 3, topColor: '#e0b020', hair: 'court', pants: '#222' } },
  { id: 'ibara', name: 'Mme Ibara', role: 'Pharmacienne', spot: 'pharmacieVendor', app: { skin: 2, dress: true, topColor: '#f4f4f4', hair: 'court', glasses: true } },
  { id: 'bilongo', name: 'Maman Bilongo', role: 'Cheffe du marché', spot: 'bilongo', app: { skin: 4, dress: true, topColor: '#c0303a', hat: '#f0c030' } },
  { id: 'bertin', name: 'Bertin', role: 'Pompiste', spot: 'pompiste', app: { skin: 4, topColor: '#1e8a4a', pants: '#1e8a4a', hat: '#1e8a4a' } },
  { id: 'nkounkou', name: 'M. Nkounkou', role: 'Directeur du GEG Mfilou', spot: 'directeur', app: { skin: 5, topColor: '#f0f0f0', pants: '#2a2a3a', hair: 'court', hairColor: 5, glasses: true, shoes: '#111' } },
  { id: 'itoua', name: 'Mme Itoua', role: 'Professeure principale (Terminale)', spot: 'teacher', app: { skin: 3, dress: true, topColor: '#5a3a8a', hair: 'court' } },
  { id: 'ngoma', name: 'Infirmière Ngoma', role: 'Centre de santé', spot: 'infirmiere', app: { skin: 3, dress: true, topColor: '#f8f8f8', hat: '#f8f8f8' } },
  { id: 'loubaki', name: 'Pasteur Loubaki', role: 'Pasteur', spot: 'pasteur', app: { skin: 5, topColor: '#1a1a1a', pants: '#1a1a1a', hair: 'rase', glasses: true } },
  { id: 'nsona', name: 'Grand-mère Nsona', role: 'Voisine', spot: 'nsona', app: { skin: 4, dress: true, topColor: '#6a3a8a', hat: '#f0f0f0', scale: 0.92 } },
  { id: 'malonga', name: 'Papa Malonga', role: 'Voisin éleveur', spot: 'malonga', app: { skin: 5, topColor: '#7a5a3a', hair: 'rase', hairColor: 5, beard: 'courte' } },
  { id: 'mavoungou', name: 'Sergent Mavoungou', role: 'Police', spot: 'police', app: { skin: 4, topColor: '#2f4a7a', pants: '#2f4a7a', hat: '#1a2a4a', shoes: '#111' } },
  { id: 'wewa1', name: 'Wewa Rocky', role: 'Moto-taxi', spot: 'wewa1', app: { skin: 4, topColor: '#f2c14e', hat: '#c02020' }, moto: true },
  { id: 'vendeurAuto', name: 'M. Okombi', role: 'Vendeur — Auto Occasion Mfilou', spot: 'vendeurAuto', app: { skin: 4, topColor: '#f2f2f2', pants: '#1a1a2a', hair: 'court', glasses: true, watch: true } },
  // la bande d'amis
  { id: 'emmanuel', name: 'Emmanuel', role: 'Ton meilleur ami', spot: 'emmanuelQuartier', friend: true, app: { skin: 4, hair: 'afro', topColor: '#e03a3a', pants: '#2a3a5a', shoes: '#f2f2f2', watch: true } },
  { id: 'mk', name: 'MK', role: 'Ton ami, toujours avec Emmanuel', spot: 'mkQuartier', friend: true, app: { skin: 3, hair: 'court', topColor: '#1a5ad0', pants: '#1a1a1a', hat: '#111111', shoes: '#e03a3a' } },
  { id: 'prince', name: 'Prince', role: 'Ton ami, le sapeur de la bande', spot: 'princeFoot', friend: true, app: { skin: 2, hair: 'crete', topColor: '#f2f2f2', pants: '#c03030', glasses: true, shoes: '#3a2a1a', watch: true } },
  { id: 'aldi', name: 'Aldie', role: 'Ton ami, le plus petit de la bande', spot: 'aldiFoot', friend: true, app: { skin: 5, hair: 'rase', topColor: '#3aa060', pants: '#2b2f3a', scale: 0.8 } },
  { id: 'junior', name: 'Junior', role: 'Ton ami (il a une moto)', spot: 'junior', friend: true, app: { skin: 4, hair: 'crete', topColor: '#1a1a1a', pants: '#2a3a5a', shoes: '#f2f2f2' } },
  { id: 'sita', name: 'Sita', role: 'Ton ami, le calme de la bande', spot: 'sitaQuartier', friend: true, app: { skin: 5, hair: 'dreadlocks', topColor: '#6a8a3a', pants: '#4a3a2a' } },
  { id: 'padou', name: 'Padou', role: 'Ton ami, le blagueur', spot: 'padouQuartier', friend: true, app: { skin: 3, hair: 'dreadlocks', topColor: '#f2c14e', pants: '#1a1a1a', shoes: '#f2f2f2' } },
  { id: 'germe', name: 'Germe', role: 'Ton ami, il connaît tout le quartier', spot: 'germeQuartier', friend: true, app: { skin: 4, hair: 'afro', topColor: '#8a4a1a', pants: '#2a2a3a', shoes: '#f2f2f2' } },
  { id: 'lia', name: 'Lia', role: 'Ton amie', spot: 'germeQuartier', friend: true, app: { skin: 2, dress: true, topColor: '#e05a9a', hair: 'tresses', scale: 0.95 } },
  { id: 'ave', name: 'Avé', role: 'Ton amie, la plus studieuse', spot: 'germeQuartier', friend: true, app: { skin: 3, dress: true, topColor: '#f2c14e', hair: 'court', glasses: true, scale: 0.95 } },
  // les sœurs du quartier
  { id: 'berca', name: 'Berca', role: 'La sœur du quartier', spot: 'berca', friend: true, app: { skin: 3, dress: true, topColor: '#e07a9a', hair: 'tresses' } },
  { id: 'orcia', name: 'Orcia', role: 'La sœur du quartier, amie de Berca', spot: 'orciaChaise', friend: true, app: { skin: 3, dress: true, topColor: '#f2c14e', hair: 'tresses', scale: 0.9 } },
  { id: 'hela', name: 'Héla', role: 'La petite du quartier', spot: 'jeuSoeurs', app: { skin: 3, dress: true, topColor: '#40c0c0', hair: 'tresses', scale: 0.6 } },
  { id: 'piepie', name: 'Piépié', role: 'Le pagailleur du quartier', spot: 'piepie', app: { skin: 4, hair: 'crete', topColor: '#ff7a1a', pants: '#6a6a5a', hat: '#1a1a1a' } },
  { id: 'merveland', name: 'Merveland', role: 'Le grand footballeur du quartier', spot: 'merveland', app: { skin: 5, hair: 'court', topColor: '#d02a2a', pants: '#f2f2f2', shoes: '#f2c14e', scale: 1.08 } },
  { id: 'agentAero', name: 'Mlle Ngakosso', role: 'Agente d\'accueil à l\'aéroport', spot: 'agentAero', app: { skin: 2, dress: true, topColor: '#0f3a6a', hat: '#0f3a6a', hair: 'court' } },
  { id: 'wewa2', name: 'Wewa Destin', role: 'Moto-taxi', spot: 'wewa2', app: { skin: 5, topColor: '#2a7ad0' }, moto: true },
];

// Emploi du temps : [heureDébut, heureFin, spot, pose|mode]. { wd: semaine, we: dimanche, sa: samedi (fête) }
// Modes : away (absent), play, foot, roam, dance, suit:<id>. Les déplacements se font à pied (graphe de marche).
const FAM_WD = {
  maman: [[5, 6, 'maman', 'cook'], [6, 6.4, 'dMaman', 'sit'], [6.4, 9, 'maman', 'cook'], [9, 10.5, 'mamanMarche', 'idle'], [10.5, 19.5, 'maman', 'cook'], [19.5, 20.25, 'dMaman', 'sit'], [20.25, 21.5, 'tvMaman', 'sit'], [21.5, 29, 'mamanNuit', 'sleep']],
  papa: [[5, 6, 'papa', 'sit'], [6, 6.4, 'dPapa', 'sit'], [6.4, 7, 'papa', 'sit'], [7, 15.5, 'papa', 'away'], [15.5, 19.5, 'papa', 'sit'], [19.5, 20.25, 'dPapa', 'sit'], [20.25, 22, 'tvPapa', 'sit'], [22, 29.5, 'papaNuit', 'sleep']],
  clorene: [[5, 6, 'cloreneNuit', 'sleep'], [6, 6.4, 'dClorene', 'sit'], [6.4, 7.3, 'cloreneCuisine', 'scrub'], [7.3, 15, 'cloreneSalon', 'away'], [15, 19.5, 'cloreneCuisine', 'chat'], [19.5, 20.25, 'dClorene', 'sit'], [20.25, 23, 'cloreneSalon', 'study'], [23, 29, 'cloreneNuit', 'sleep']],
  grace: [[5, 6, 'graceNuit', 'sleep'], [6, 6.4, 'dMalachie', 'sit'], [6.4, 7, 'grace', 'study'], [7, 12.5, 'graceEcole', 'idle'], [12.5, 19.5, 'grace', 'study'], [19.5, 20.25, 'dMalachie', 'sit'], [20.25, 21, 'tvMalachie', 'sit'], [21, 29, 'graceNuit', 'sleep']],
};
const FAM_WE = {
  maman: [[5, 7.5, 'maman', 'cook'], [7.5, 8, 'dMaman', 'sit'], [8, 10, 'mamanMarche', 'idle'], [10, 13, 'maman', 'cook'], [13, 13.75, 'dMaman', 'sit'], [13.75, 19.5, 'maman', 'cook'], [19.5, 20.25, 'dMaman', 'sit'], [20.25, 21.5, 'tvMaman', 'sit'], [21.5, 29, 'mamanNuit', 'sleep']],
  papa: [[5, 7.5, 'papa', 'sit'], [7.5, 8, 'dPapa', 'sit'], [8, 13, 'papa', 'sit'], [13, 13.75, 'dPapa', 'sit'], [13.75, 19.5, 'papa', 'sit'], [19.5, 20.25, 'dPapa', 'sit'], [20.25, 22, 'tvPapa', 'sit'], [22, 29.5, 'papaNuit', 'sleep']],
  clorene: [[5, 7.5, 'cloreneNuit', 'sleep'], [7.5, 8, 'dClorene', 'sit'], [8, 13, 'cloreneCuisine', 'chat'], [13, 13.75, 'dClorene', 'sit'], [13.75, 19.5, 'cloreneSalon', 'study'], [19.5, 20.25, 'dClorene', 'sit'], [20.25, 23, 'cloreneSalon', 'chat'], [23, 29, 'cloreneNuit', 'sleep']],
  grace: [[5, 7.5, 'graceNuit', 'sleep'], [7.5, 8, 'dMalachie', 'sit'], [8, 13, 'jeuSoeurs', 'play'], [13, 13.75, 'dMalachie', 'sit'], [13.75, 19.5, 'grace', 'study'], [19.5, 20.25, 'dMalachie', 'sit'], [20.25, 21, 'tvMalachie', 'sit'], [21, 29, 'graceNuit', 'sleep']],
};
// amis : arrêt de bus 6h00-6h30, cours au GEG Mfilou, puis le quartier
const friend = (stop, seat, aft, aftPose, we, wePose, evening = 19.5) => {
  const party = [[5, 9, aft, 'away'], [9, 18, we, wePose], [18, 22.5, 'fete' + stop, 'dance'], [22.5, 29, aft, 'away']];
  return {
    wd: [[5, 6, aft, 'away'], [6, 6.5, 'arretAmi' + stop, stop % 3 ? 'chat' : 'idle'], [6.5, 12.75, 'seat' + seat, 'sit'], [12.75, 13.5, 'cour' + (stop % 8), 'chat'], [13.5, evening, aft, aftPose], [evening, 29, aft, 'away']],
    we: [[5, 9, aft, 'away'], [9, evening, we, wePose], [evening, 29, aft, 'away']],
    sa: party,
  };
};
export const SCHEDULES = {
  emmanuel: friend(0, 4, 'emmanuelQuartier', 'chat', 'emmanuelQuartier', 'chat', 20),
  mk: friend(1, 6, 'mkQuartier', 'talk', 'mkQuartier', 'talk', 20),
  aldi: friend(2, 2, 'aldiFoot', 'chat', 'aldiFoot', 'chat'),
  berca: friend(3, 3, 'berca', 'sit', 'berca', 'sit', 20.5),
  prince: friend(4, 12, 'princeFoot', 'talk', 'princeFoot', 'talk'),
  sita: friend(5, 13, 'sitaQuartier', 'chat', 'sitaQuartier', 'chat'),
  padou: friend(6, 7, 'padouQuartier', 'talk', 'padouQuartier', 'talk'),
  germe: friend(7, 20, 'germeQuartier', 'roam', 'germeQuartier', 'roam'),
  lia: friend(8, 21, 'germeQuartier', 'suit:germe', 'germeQuartier', 'suit:germe'),
  ave: friend(9, 22, 'germeQuartier', 'suit:germe', 'germeQuartier', 'suit:germe'),
  junior: { wd: [[5, 6, 'junior', 'idle'], [6, 6.5, 'junior', 'idle'], [6.5, 12.75, 'seat14', 'sit'], [12.75, 19.5, 'junior', 'idle'], [19.5, 24, 'juniorNganda', 'dance'], [24, 29, 'junior', 'idle']],
    we: [[5, 19.5, 'junior', 'idle'], [19.5, 24, 'juniorNganda', 'dance'], [24, 29, 'junior', 'idle']],
    sa: [[5, 18, 'junior', 'idle'], [18, 22.5, 'fete10', 'dance'], [22.5, 29, 'junior', 'idle']] },
  orcia: { wd: [[5, 7.5, 'orciaChaise', 'away'], [7.5, 12.5, 'orciaChaise', 'away'], [12.5, 20.5, 'orciaChaise', 'sit'], [20.5, 29, 'orciaChaise', 'away']],
    we: [[5, 8, 'orciaChaise', 'away'], [8, 20.5, 'orciaChaise', 'sit'], [20.5, 29, 'orciaChaise', 'away']],
    sa: [[5, 8, 'orciaChaise', 'away'], [8, 18, 'orciaChaise', 'sit'], [18, 22.5, 'fete11', 'dance'], [22.5, 29, 'orciaChaise', 'away']] },
  hela: [[5, 7.5, 'jeuSoeurs', 'away'], [7.5, 18.5, 'jeuSoeurs', 'play'], [18.5, 29, 'jeuSoeurs', 'away']],
  merveland: { wd: [[5, 7, 'merveland', 'away'], [7, 18.5, 'merveland', 'foot'], [18.5, 29, 'merveland', 'away']],
    we: [[5, 7, 'merveland', 'away'], [7, 18.5, 'merveland', 'foot'], [18.5, 29, 'merveland', 'away']],
    sa: [[5, 7, 'merveland', 'away'], [7, 17.5, 'merveland', 'foot'], [18, 22.5, 'fete12', 'dance'], [22.5, 29, 'merveland', 'away']] },
  piepie: { wd: [[5, 6.5, 'piepie', 'away'], [6.5, 21, 'piepie', 'roam'], [21, 29, 'piepie', 'away']],
    we: [[5, 6.5, 'piepie', 'away'], [6.5, 21, 'piepie', 'roam'], [21, 29, 'piepie', 'away']],
    sa: [[5, 6.5, 'piepie', 'away'], [6.5, 18, 'piepie', 'roam'], [18, 22.5, 'fete13', 'dance'], [22.5, 29, 'piepie', 'away']] },
  itoua: { wd: [[5, 6.4, 'teacher', 'away'], [6.4, 13, 'teacher', 'talk'], [13, 29, 'teacher', 'away']], we: [[5, 29, 'teacher', 'away']] },
  nkounkou: [[5, 6.3, 'directeur', 'away'], [6.3, 18.5, 'directeur', 'idle'], [18.5, 29, 'directeur', 'away']],
  maman: { wd: FAM_WD.maman, we: FAM_WE.maman }, papa: { wd: FAM_WD.papa, we: FAM_WE.papa },
  clorene: { wd: FAM_WD.clorene, we: FAM_WE.clorene }, grace: { wd: FAM_WD.grace, we: FAM_WE.grace },
};
const MOVE_MODES = ['play', 'foot', 'roam', 'dance'];
export const FAMILY = ['maman', 'papa', 'clorene', 'grace'];
export const FRIENDS = ['emmanuel', 'mk', 'prince', 'aldi', 'junior', 'sita', 'padou', 'germe', 'lia', 'ave', 'berca', 'orcia'];
const PIEPIE_BARKS = ['Hé hé ! Closthène, tu as perdu ta chaussure ?', 'Je suis le roi de Massina !', 'Ta coupe-là, c\'est le coiffeur qui a fait grève ?', 'Qui m\'attrape gagne 1 000 francs ! Ha ha !', 'Wewa ! Wewa ! … Non, je rigole.'];
const FRIEND_BARKS = {
  emmanuel: ['Ndeko, on se voit à 6h30 à l\'arrêt !', 'Closthène ! Viens ici, mon frère !'],
  mk: ['Emmanuel, attends-moi !', 'Moi je serai ingénieur, tu vas voir.'],
  aldi: ['Je suis petit mais je cours vite !', 'Eh, ne m\'appelez pas « le petit » !'],
  padou: ['Ce soir il y a match à la télé !', 'Massina na biso !', 'Tu connais la blague du wewa ?'],
  prince: ['Regarde mes chaussures, c\'est de la vraie sape.', 'L\'élégance, ça ne s\'achète pas… enfin un peu.'],
  sita: ['Doucement, on a le temps.', 'Tu as révisé pour le devoir ?'],
  germe: ['Suivez-moi, je connais un raccourci !', 'Ici tout le monde me connaît.'],
  lia: ['Germe, ralentis !', 'On va où encore ?'],
  ave: ['Le bac, c\'est dans quelques mois…', 'Lia, tu as pris ton cahier ?'],
  berca: ['Héla ! Ne t\'éloigne pas !', 'Closthène, tu viens à l\'école demain ?'],
  orcia: ['Berca, tu as vu la nouvelle tresse ?', 'Mbote Closthène !'],
  clorene: ['Closthène, aide un peu maman !', 'L\'université, c\'est dur mais j\'y arrive.'],
  grace: ['Grand frère, tu joues avec moi ?', 'J\'ai eu 15 en maths !'],
  merveland: ['Passe-moi le ballon !', 'Un jour je jouerai pour les Diables Rouges !', 'Qui veut me défier ?'],
};
// discussions entre personnages (A dit, B répond)
const CONVOS = {
  'maman|papa': [['Clotaire, le prix du manioc a encore monté.', 'Hélène, on va se débrouiller, comme toujours.'], ['Tu as vu Closthène ce matin ?', 'Il est parti tôt. C\'est un garçon sérieux.']],
  'clorene|maman': [['Clorene, coupe-moi les oignons s\'il te plaît.', 'Oui maman, j\'arrive.'], ['Tu rentres tard demain ?', 'Non maman, juste après les cours.']],
  'clorene|grace': [['Malachie, tu as fini tes devoirs ?', 'Presque ! Tu m\'aides en maths ?'], ['Rends-moi mon peigne !', 'C\'est pas moi, c\'est Closthène !']],
  'grace|papa': [['Papa, regarde mon cahier !', 'Très bien, ma fille. Continue comme ça.']],
  'grace|maman': [['Maman, je peux aller jouer dehors ?', 'Après les devoirs, pas avant.']],
  'clorene|papa': [['Papa, il faut payer les frais à l\'université.', 'Je sais, ma fille. Laisse-moi un peu de temps.']],
  'emmanuel|mk': [['MK, tu as vu le match d\'hier ?', 'Ndeko, c\'était chaud ! Les Diables Rouges ont tout donné.'], ['Demain on attend Closthène à l\'arrêt.', 'Oui, sinon il va encore rater le bus.']],
  'aldi|prince': [['Aldie, regarde mes chaussures, c\'est de la vraie sape.', 'Prince, tu as dépensé combien encore ?']],
  'padou|sita': [['Sita, ce soir on va au terrain ?', 'Si Merveland est là, on va encore perdre.'], ['Tu connais la blague du taxi ?', 'Padou, tu me l\'as racontée cent fois.']],
  'germe|lia': [['On fait le tour du quartier ?', 'On marche, on marche !']],
  'ave|lia': [['Lia, tu as du crédit ?', 'Non, zéro unité. Comme toujours.']],
  'ave|germe': [['Germe, on révise ce soir ?', 'Après la promenade, promis.']],
  'berca|orcia': [['Orcia, surveille Héla, je reviens.', 'Oui, grande sœur.'], ['Tu vas à la fête samedi ?', 'Bien sûr ! Toute la rue sera là.']],
  'aldi|merveland': [['Merveland, apprends-moi ton dribble !', 'Il faut d\'abord grandir un peu, petit !']],
  'merveland|prince': [['Prince, tu joues en mocassins ?', 'La sape d\'abord, le foot après.']],
};

const SHIRTS = ['#d04a2a', '#2a7ad0', '#f2c14e', '#3aa060', '#f2f2f2', '#8a3ad0', '#1a1a1a', '#e07a9a', '#40c0c0', '#c08040'];
const PANTS = ['#2b2f3a', '#2a3a5a', '#4a3a2a', '#1a1a1a', '#6a6a5a', '#f0e8d8'];
const FIRST = ['Christ', 'Merveille', 'Exaucé', 'Divine', 'Bienvenu', 'Prisca', 'Rodrigue', 'Gloire', 'Arnaud', 'Ornella', 'Fortuné', 'Sandrine', 'Dieudonné', 'Patience', 'Hervé', 'Nadège', 'Japhet', 'Ruth', 'Brel', 'Chancel'];
const BARKS = ['Mbote !', 'Boni ?', 'Il fait chaud aujourd\'hui…', 'Le courant est revenu ?', 'On dit quoi ?', 'Ça va un peu.', 'Les affaires ne marchent pas.', 'Bonne journée, ndeko.', 'Tu as vu le match hier ?'];
const RAIN_BARKS = ['Mvula ! Il pleut !', 'Ah, la pluie !', 'Cours, ça va mouiller !'];
const BUMP_BARKS = ['Eh ! Doucement !', 'Tu cours après quoi ?', 'Fais attention, ndeko !', 'Aïe ! Regarde devant toi !'];

export class NPC {
  constructor(def) {
    this.def = def; this.id = def.id; this.name = def.name; this.role = def.role || 'Habitant de Massina';
    this.char = new Character(def.app || {});
    this.group = this.char.group;
    this.pos = new THREE.Vector3(); this.heading = 0; this.pose = 'idle'; this.speed = 0;
    this.kind = def.kind || 'named'; this.visible = true; this.talking = false;
    this.barkT = rand(4, 14); this.bumpCd = 0; this.react = 0;
    this.path = null; this.from = -1; this.to = -1; this.off = rand(-0.8, 0.8);
    this.walkSpeed = rand(1.0, 1.45); this.event = null; this.creditCd = 0; this.fallen = 0;
    this.hidden = false; this.knocked = 0;
  }
  place(x, z, h, pose) { this.pos.set(x, 0, z); this.heading = h ?? this.heading; this.pose = pose || 'idle'; this.group.position.copy(this.pos); this.group.rotation.y = this.heading; }
}

export class NPCManager {
  constructor(scene) {
    this.scene = scene; this.list = []; this.byId = {}; this.t = 0;
    const W = G.world, S = W.spots;
    // spots supplémentaires de l'emploi du temps
    S.mamanNuit = { x: 23.6, z: 33.0, h: 0 }; S.papaNuit = { x: 24.4, z: 33.0, h: 0 };
    S.graceEcole = { x: 84, z: -22, h: Math.PI }; S.graceNuit = { x: 13.0, z: 26.5, h: 0 };
    S.cloreneNuit = { x: 17.4, z: 34.1, h: Math.PI / 2 }; S.cloreneCuisine = { x: 15.5, z: 38.6, h: -Math.PI / 2 - 0.4 };
    S.cloreneSalon = { x: 17.2, z: 29.2, h: 0 };
    // repas en famille autour de la table du salon
    S.dPapa = { x: 15.2, z: 31.2, h: Math.PI }; S.dMaman = { x: 17.2, z: 31.2, h: Math.PI };
    S.dClorene = { x: 17.2, z: 29.2, h: 0 }; S.dMalachie = { x: 16.2, z: 29.2, h: 0 }; S.dPlayer = { x: 15.2, z: 29.2, h: 0 };
    S.familyTable = { x: 16.2, z: 30.2 };
    S.tvMaman = { x: 13.3, z: 25.9, h: Math.PI / 2 }; S.tvPapa = { x: 13.3, z: 26.7, h: Math.PI / 2 }; S.tvMalachie = { x: 13.3, z: 27.4, h: Math.PI / 2 };
    const st = W.marketStalls[Math.min(4, W.marketStalls.length - 1)]; S.mamanMarche = { x: st.x, z: st.z + 1.5, h: Math.PI };
    S.juniorNganda = { x: 40.5, z: 6.4, h: 0 };
    S.emmanuelQuartier = { x: 3.9, z: 27.6, h: 0 }; S.mkQuartier = { x: 3.9, z: 28.9, h: Math.PI };
    S.aldiFoot = { x: -94.0, z: 68.4, h: 0 }; S.princeFoot = { x: -95.6, z: 68.4, h: 0 };
    S.padouQuartier = { x: 1.8, z: 50.0, h: 0 }; S.sitaQuartier = { x: 1.8, z: 51.4, h: Math.PI };
    S.germeQuartier = { x: -1.6, z: 38.0, h: 0 };
    S.merveland = { x: -95, z: 89, h: 0 }; S.piepie = { x: -30, z: 6.2, h: 0 };
    // la fête du quartier (samedi soir) : cercle de danse dans la rue
    S.fete = { x: 0, z: 86 };
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; S['fete' + i] = { x: Math.cos(a) * 2.6, z: 86 + Math.sin(a) * 2.6, h: Math.atan2(-Math.cos(a), -Math.sin(a)) }; }
    for (const def of ROSTER) {
      const n = new NPC(def); const sp = S[def.spot];
      n.place(sp.x, sp.z, sp.h ?? 0, sp.pose || 'idle');
      n.home = def.spot; n.friend = !!def.friend;
      if (def.id === 'piepie') { n.kind = 'piepie'; n.walkSpeed = 1.6; const k = 1; n.from = k; n.to = W.nav.adj[k][0]; }
      n.phase = def.id === 'hela' ? Math.PI : rand(0, 6);
      if (def.moto) { const mt = buildMoto(pick([0xc02020, 0x202020, 0x2050a0])); mt.position.set(sp.x, 0, sp.z); mt.rotation.y = sp.h; scene.add(mt); n.pose = 'ride'; n.place(sp.x, sp.z, sp.h, 'ride'); n.group.position.y = 0.05; n.fixedY = 0.05; }
      this.add(n);
    }
    // vendeuses du marché
    W.marketStalls.forEach((st, i) => {
      if (i % 2) return;
      const n = new NPC({ id: 'vend' + i, name: pick(['Maman Ngouabi', 'Maman Okemba', 'Ya Clarisse', 'Maman Mampouya', 'Ya Bijou', 'Maman Kimbembe']), role: 'Vendeuse au marché', app: { skin: randi(2, 5), dress: true, topColor: pick(SHIRTS), hat: pick(SHIRTS) } });
      n.kind = 'vendor'; n.place(st.x, st.z - 2.6, 0, i % 4 ? 'sit' : 'idle'); this.add(n);
    });
    // clients du nganda
    [[35.7, 7.8, Math.PI / 2], [41.5, 7.8, -Math.PI / 2], [45.7, 7.8, -Math.PI / 2]].forEach(([x, z, h], i) => {
      const n = new NPC({ id: 'client' + i, name: pick(FIRST), role: 'Client du nganda', app: { skin: randi(2, 5), topColor: pick(SHIRTS), pants: pick(PANTS), hair: pick(['court', 'rase', 'afro']) } });
      n.kind = 'patron'; n.place(x, z, h, 'sit'); this.add(n);
    });
    // groupes qui discutent
    [[-28.5, 6.6, -26.9, 6.6], [62.2, 20, 62.2, 21.6], [-1.6, 45, -1.6, 46.6]].forEach(([ax, az, bx, bz], i) => {
      const a = this.makeAnon('chatA' + i), b = this.makeAnon('chatB' + i);
      a.kind = b.kind = 'chat'; a.partner = b; b.partner = a;
      a.place(ax, az, Math.atan2(bx - ax, bz - az), 'chat'); b.place(bx, bz, Math.atan2(ax - bx, az - bz), 'talk');
      this.add(a); this.add(b);
    });
    // passants qui se promènent
    for (let i = 0; i < 18; i++) {
      const n = this.makeAnon('walker' + i); n.kind = 'walker';
      const k = randi(0, W.nav.nodes.length - 1), nd = W.nav.nodes[k];
      n.from = k; n.to = pick(W.nav.adj[k]); n.place(nd.x + n.off, nd.z + n.off, 0, 'idle');
      // départ réparti le long de l'arête
      const t = Math.random(), b = W.nav.nodes[n.to]; n.pos.x = nd.x + (b.x - nd.x) * t + n.off; n.pos.z = nd.z + (b.z - nd.z) * t + n.off;
      this.add(n);
    }
    // élèves en uniforme (kaki)
    for (let i = 0; i < 6; i++) {
      const n = new NPC({ id: 'eleve' + i, name: pick(FIRST), role: 'Élève du lycée', app: { skin: randi(2, 5), topColor: '#c8b078', pants: i % 2 ? '#2a3a6a' : '#c8b078', dress: i % 2 === 0, hair: pick(['court', 'rase', 'tresses']), scale: 0.92 } });
      n.kind = 'walker'; n.student = true;
      const k = randi(0, W.nav.nodes.length - 1), nd = W.nav.nodes[k]; n.from = k; n.to = pick(W.nav.adj[k]); n.place(nd.x, nd.z, 0);
      this.add(n);
    }
    // enfants qui jouent au foot
    const f = S.field;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 }));
    this.ball.castShadow = true; this.ball.position.set(f.x, 0.12, f.z); scene.add(this.ball);
    this.ballV = new THREE.Vector3();
    for (let i = 0; i < 6; i++) {
      const n = new NPC({ id: 'kid' + i, name: pick(['Petit Bryan', 'Mavie', 'Kévin', 'Dorcas', 'Bob', 'Fabrice']), role: 'Enfant du quartier', app: { skin: randi(2, 5), topColor: i < 3 ? '#d02a2a' : '#f2f2f2', pants: '#2a2a2a', scale: 0.68, hair: pick(['rase', 'court']) } });
      n.kind = 'kid'; n.walkSpeed = rand(2.5, 3.6); n.place(f.x + rand(-10, 10), f.z + rand(-6, 6), 0); this.add(n);
    }
    // camarades de classe (Terminale, GEG Mfilou) : présents en cours du lundi au vendredi
    [0, 1, 8, 9, 10, 11, 15, 16, 17, 18, 19, 23, 24, 26, 28].forEach((seat, i) => {
      const fem = i % 2 === 0;
      const n = new NPC({ id: 'camarade' + i, name: pick(FIRST), role: 'Élève de Terminale au GEG Mfilou', app: { skin: randi(2, 5), topColor: '#c8b078', pants: fem ? '#c8b078' : '#2a3a6a', dress: fem, hair: fem ? 'tresses' : pick(['court', 'rase']), scale: 0.95 } });
      n.sched = { wd: [[5, 6.6, 'seat' + seat, 'away'], [6.6, 12.75, 'seat' + seat, 'sit'], [12.75, 13.4, 'cour' + (i % 8), 'chat'], [13.4, 29, 'seat' + seat, 'away']], we: [[5, 29, 'seat' + seat, 'away']] };
      n.place(S['seat' + seat].x, S['seat' + seat].z, Math.PI, 'sit'); n.hidden = true; n.home = 'seat' + seat;
      this.add(n);
    });
    this.first = true; this.convoT = 8; this.pending = [];
  }
  makeAnon(id) {
    const fem = Math.random() < 0.45;
    return new NPC({ id, name: pick(FIRST), role: 'Habitant de Massina', app: { skin: randi(1, 5), topColor: pick(SHIRTS), pants: pick(PANTS), dress: fem && Math.random() < 0.6, hair: fem ? pick(['tresses', 'afro', 'court']) : pick(['court', 'rase', 'afro', 'dreadlocks', 'crete']), beard: !fem && Math.random() < 0.3 ? 'courte' : 'aucune', hat: Math.random() < 0.15 ? pick(SHIRTS) : null } });
  }
  add(n) { this.list.push(n); this.byId[n.id] = n; this.scene.add(n.group); }

  update(dt) {
    const P = G.player, cam = G.three.camera.position, hour = G.state.time % 24;
    const raining = G.state.weather === 'pluie';
    const night = hour >= 22 || hour < 5;
    this.t += dt;
    const W = G.world;
    let shadowBudget = 6;
    for (const n of this.list) {
      const dCam = Math.hypot(n.pos.x - cam.x, n.pos.z - cam.z);
      const dP = Math.hypot(n.pos.x - P.pos.x, n.pos.z - P.pos.z);
      n.distP = dP;
      // la nuit, une partie des passants rentre chez eux
      const hide = (n.kind === 'walker' && night && (n.id.charCodeAt(n.id.length - 1) % 3 !== 0)) || (n.kind === 'kid' && (hour < 7 || hour > 18.5)) || (n.student && (hour < 6.5 || hour > 18));
      if (n.kind !== 'named' && n.kind !== 'piepie' && hide !== n.hidden) { if (!hide || dP > 30) n.hidden = hide; }
      const vis = !n.hidden && dCam < (G.QUALITY?.[G.settings.quality]?.npc || 65);
      n.visible = vis; n.group.visible = vis;
      if (n.knocked > 0) { n.knocked -= dt; if (vis) n.char.animate(dt, 0, false, 'fallen'); continue; }
      // dans le bus : la position est gérée par le système de bus (city.js)
      if (n.onBus) { if (vis) { n.group.position.set(n.pos.x, n.fixedY || 0, n.pos.z); n.group.rotation.y = n.heading; n.char.animate(dt, 0, false, 'sit'); } continue; }
      // emploi du temps (semaine / samedi / dimanche) avec déplacements à pied
      let sch = n.sched || SCHEDULES[n.id];
      if (sch && !Array.isArray(sch)) { const wd = (G.state.day - 1) % 7; sch = wd < 5 ? sch.wd : (wd === 5 && sch.sa ? sch.sa : sch.we); }
      n.mode = null;
      if (sch && !n.talking && !n.follow && !n.onBus && !n.busWait && !n.outing) {
        const h = hour < 5 ? hour + 24 : hour;
        const e = sch.find(([a, b]) => h >= a && h < b) || sch[0];
        const key = e[0] + '|' + e[2] + '|' + e[3];
        if (n.curKey !== key) { n.curKey = key; this._transition(n, e, dP, dCam); }
        else if (!n.goto && !n.hidden && !MOVE_MODES.includes(e[3]) && !e[3].startsWith('suit:') && e[3] !== 'away') n.pose = e[3];
        if (e[3] !== 'away' && !n.goto) n.mode = e[3];
      }
      if (n.hidden && (n.kind === 'named' || n.kind === 'piepie')) { n.visible = false; n.group.visible = false; continue; }
      // logique par type
      if (n.outing === 'foot' && !n.talking) { this._kid(n, dt, 4.2); n.pose = 'idle'; if ((n.outT -= dt) <= 0) { n.outing = null; n.curKey = null; } }
      else if (n.follow && !n.talking) this._follow(n, dt);
      else if (n.goto && !n.talking) this._goto(n, dt);
      else if (n.kind === 'walker' && !n.talking && !n.event) this._walk(n, dt, raining);
      else if (n.kind === 'kid') this._kid(n, dt);
      else if (n.kind === 'piepie' && !n.talking && (n.mode === 'roam' || n.flee)) this._piepie(n, dt, dP);
      else if (n.mode === 'play' && !n.talking) this._play(n, dt);
      else if (n.mode === 'dance' && !n.talking) { n.pose = 'dance'; n.speed = 0; }
      else if (n.mode === 'roam' && !n.talking) this._roam(n, dt);
      else if (n.mode && n.mode.startsWith('suit:') && !n.talking) this._suit(n, dt, this.byId[n.mode.slice(5)]);
      else if (n.mode === 'foot' && !n.talking) { if (dP < 3.5 || G.city?.challenge) { n.speed = 0; n.pose = 'idle'; } else { this._kid(n, dt, 4.6); n.pose = 'idle'; } }
      else n.speed = 0;
      // se tourner vers le joueur s'il est proche (PNJ immobiles debout)
      if (!n.talking && n.kind !== 'walker' && n.kind !== 'kid' && n.kind !== 'piepie' && !n.follow && !n.goto && n.speed < 0.1 && dP < 3.2 && !['sit', 'cook', 'sleep', 'ride', 'study'].includes(n.pose)) {
        n.heading = angleLerp(n.heading, Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), clamp(dt * 4, 0, 1));
      }
      if (n.talking) n.heading = angleLerp(n.heading, Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), clamp(dt * 6, 0, 1));
      // bousculade
      n.bumpCd -= dt; n.creditCd -= dt;
      if (dP < 0.75 && !G.vehicles.driving && vis && n.kind !== 'named') {
        const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
        n.pos.x += (dx / l) * (0.75 - dP); n.pos.z += (dz / l) * (0.75 - dP);
        if (P.running && n.bumpCd <= 0 && n.kind !== 'piepie') { n.bumpCd = 4; G.ui.bubble(n, pick(BUMP_BARKS), 2.2); G.state.stats.reputation = Math.max(-100, G.state.stats.reputation - 0.5); }
      }
      // percuté par la moto du joueur
      const mv = G.vehicles.driving;
      if (mv && Math.abs(mv.speed) > 4 && vis && n.knocked <= 0 && dP < 1.0 && !['sit', 'ride'].includes(n.pose)) this._hitByPlayer(n, mv);
      // bavardages
      n.barkT -= dt;
      if (n.barkT <= 0 && vis && dP < 14 && !n.talking && G.mode === 'play') {
        n.barkT = rand(10, 22);
        const line = this._bark(n, raining, hour);
        if (line) G.ui.bubble(n, line, 3);
      }
      if (vis) {
        n.group.position.set(n.pos.x, n.fixedY || 0, n.pos.z); n.group.rotation.y = n.heading;
        const pose = n.talking && !['sit', 'ride', 'cook', 'sleep'].includes(n.pose) ? 'talk' : (raining && n.kind === 'walker' ? 'idle' : n.pose);
        n.char.animate(dt, n.speed, false, pose);
        const sh = dCam < 22 && shadowBudget-- > 0; if (n._sh !== sh) { n.char.setShadows(sh); n._sh = sh; }
      }
    }
    this.first = false;
    this._convos(dt);
    // ballon
    if (this.ball) {
      this.ballV.multiplyScalar(1 - 1.2 * dt);
      this.ball.position.addScaledVector(this.ballV, dt);
      const f = W.spots.field; this.ball.position.x = clamp(this.ball.position.x, f.x - 22, f.x + 22); this.ball.position.z = clamp(this.ball.position.z, f.z - 17, f.z + 17);
      this.ball.rotation.x += this.ballV.z * dt * 3; this.ball.rotation.z -= this.ballV.x * dt * 3;
      // le joueur peut taper dans le ballon
      const bp = this.ball.position, dpb = Math.hypot(bp.x - P.pos.x, bp.z - P.pos.z);
      if (dpb < 0.55 && P.speed > 0.5) { this.lastKick = 'player'; this.ballV.set(Math.sin(P.heading) * (P.running ? 11 : 6), 0, Math.cos(P.heading) * (P.running ? 11 : 6)); G.audio?.tone(180, 0.08, 'sine', 0.2); }
    }
  }
  _bark(n, raining, hour) {
    if (raining && n.kind === 'walker') return pick(RAIN_BARKS);
    if (n.id === 'piepie') return pick(PIEPIE_BARKS);
    if (FRIEND_BARKS[n.id] && Math.random() < 0.5) return pick(FRIEND_BARKS[n.id]);
    if (n.id === 'ngudi') return pick(['Beignets chauds ! 25 francs !', 'Mikate ya sika ! Beignets !', 'Closthène, viens m\'aider mon fils !']);
    if (n.id === 'mado') return pick(['Pain frais, eau fraîche !', 'Crédit Airtel, MTN, j\'ai tout !']);
    if (n.id === 'mavoungou') { G.audio?.whistle(); return pick(['Circulez !', 'Doucement là-bas !']); }
    if (n.id.startsWith('wewa')) return pick(['Wewa ! On va où ?', 'Centre-ville 1 000 !', 'Moto, moto !']);
    if (n.id === 'fiston' && hour > 17) return pick(['Ce soir il y a la rumba !', 'Ngoma ezali kobeta !']);
    if (n.kind === 'vendor') return pick(['Tomates, piment, saka-saka !', 'Viens voir ma marchandise !', 'Poisson salé, poisson fumé !', 'Chikwangue fraîche !']);
    if (n.kind === 'kid') return pick(['Passe ! Passe !', 'Buuut !', 'Hors-jeu !']);
    if (n.kind === 'chat') return pick(['Non mais tu exagères !', 'Ha ha ha !', 'C\'est comme ça à Brazza.', 'Le prix du sucre a encore monté.', 'Ils ont dit que la route sera goudronnée…', 'Tu as entendu le nouveau son de Fally ?']);
    if (n.kind === 'patron') return pick(['Encore une tournée !', 'Ya Fiston, monte le son !', 'Ça c\'est la vraie rumba !']);
    if (n.kind === 'walker') return Math.random() < 0.6 ? pick(BARKS) : null;
    return null;
  }
  _walk(n, dt, raining) {
    const W = G.world, N = W.nav.nodes;
    const b = N[n.to]; if (!b) return;
    const tx = b.x + n.off, tz = b.z + n.off;
    const dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
    const sp = n.walkSpeed * (raining ? 2.0 : 1);
    if (d < 0.6) { const prev = n.from; n.from = n.to; const opts = W.nav.adj[n.to].filter((k) => k !== prev && !N[k].priv); n.to = opts.length ? pick(opts) : prev; n.off = rand(-0.9, 0.9); return; }
    n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt;
    n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 6, 0, 1));
    n.speed = sp;
  }
  _kid(n, dt, fast = 0) {
    const b = this.ball.position, dx = b.x - n.pos.x, dz = b.z - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { this.lastKick = n.id; const f = G.world.spots.field; const a = Math.atan2(f.x + rand(-15, 15) - b.x, f.z + rand(-10, 10) - b.z); this.ballV.set(Math.sin(a) * rand(5, 10), 0, Math.cos(a) * rand(5, 10)); G.audio && n.distP < 25 && G.audio.tone(170, 0.06, 'sine', 0.15); }
    const chase = d > 0.4 && (d < 14 || fast || n.id.endsWith('0') || n.id.endsWith('3'));
    const sp = chase ? (fast || n.walkSpeed) : 0;
    if (chase) { n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt; n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 8, 0, 1)); }
    n.speed = sp;
  }
  // suit le joueur (promenade avec les amis) ou un autre personnage (f.npc)
  _follow(n, dt) {
    const f = n.follow, i = f.i || 0, L = f.npc ? this.byId[f.npc] : G.player;
    if (!L || (f.npc && L.hidden)) { n.follow = null; f.done?.(n); return; }
    const lh = L.heading, run = L === G.player ? G.player.running : (L.speed > 2);
    const back = 1.6 + (i >> 1) * 1.1, side = (i % 2 ? 1 : -1) * (0.9 + (i >> 1) * 0.25);
    const fx = L.pos.x - Math.sin(lh) * back + Math.cos(lh) * side, fz = L.pos.z - Math.cos(lh) * back - Math.sin(lh) * side;
    const dx = fx - n.pos.x, dz = fz - n.pos.z, d = Math.hypot(dx, dz);
    if (d > 45) { n.pos.set(fx, 0, fz); }
    const sp = d > 0.5 ? clamp(d * 1.6, 1.2, run ? 6.4 : 4.2) : 0;
    if (sp) { n.pos.x += (dx / d) * Math.min(d, sp * dt); n.pos.z += (dz / d) * Math.min(d, sp * dt); resolveCircle(G.world, n.pos, 0.3, 0); n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 8, 0, 1)); }
    else n.heading = angleLerp(n.heading, lh, clamp(dt * 3, 0, 1));
    n.speed = sp; n.pose = 'idle';
    if (f.until && f.until()) { n.follow = null; f.done?.(n); }
  }
  // suit un autre PNJ (Lia et Avé derrière Germe)
  _suit(n, dt, L) {
    if (!L || L.hidden) { n.speed = 0; return; }
    if (!n._sf) n._sf = { npc: L.id, i: n.id === 'lia' ? 0 : 1 };
    n.follow = n._sf; this._follow(n, dt); n.follow = null;
  }
  // Germe fait le tour de Massina (graphe de marche, sans entrer chez les gens)
  _roam(n, dt) {
    const N = G.world.nav.nodes;
    if (n.to < 0 || !N[n.to]) { const k = this._nearestNode(n.pos.x, n.pos.z, (nd) => !nd.priv); n.from = k; n.to = k; }
    const b = N[n.to], dx = b.x - n.pos.x, dz = b.z - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6) {
      const prev = n.from; n.from = n.to;
      const opts = G.world.nav.adj[n.to].filter((k) => k !== prev && !N[k].priv && Math.abs(N[k].x) < 125 && N[k].z > -70);
      n.to = opts.length ? pick(opts) : prev; return;
    }
    const sp = 1.25; n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt;
    n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 6, 0, 1)); n.speed = sp; n.pose = 'idle';
  }
  // --- graphe de marche : plus court chemin (Dijkstra) ---
  _nearestNode(x, z, filter = () => true) {
    const N = G.world.nav.nodes; let best = -1, bd = 1e9;
    for (let k = 0; k < N.length; k++) { if (!filter(N[k])) continue; const d = Math.hypot(N[k].x - x, N[k].z - z); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  path(from, to) {
    const W = G.world, N = W.nav.nodes, adj = W.nav.adj;
    const a = this._nearestNode(from.x, from.z), b = this._nearestNode(to.x, to.z);
    const direct = Math.hypot(to.x - from.x, to.z - from.z);
    if (a < 0 || b < 0 || a === b || direct < Math.hypot(N[a].x - from.x, N[a].z - from.z) + 1) return [{ x: to.x, z: to.z }];
    const dist = new Array(N.length).fill(Infinity), prev = new Array(N.length).fill(-1), done = new Array(N.length).fill(false);
    dist[a] = 0;
    for (;;) {
      let u = -1, ud = Infinity;
      for (let k = 0; k < N.length; k++) if (!done[k] && dist[k] < ud) { ud = dist[k]; u = k; }
      if (u < 0 || u === b) break;
      done[u] = true;
      for (const v of adj[u]) { const w = ud + Math.hypot(N[u].x - N[v].x, N[u].z - N[v].z); if (w < dist[v]) { dist[v] = w; prev[v] = u; } }
    }
    if (dist[b] === Infinity) return [{ x: to.x, z: to.z }];
    const ks = []; for (let k = b; k >= 0; k = prev[k]) ks.unshift(k);
    const pts = ks.map((k) => ({ x: N[k].x, z: N[k].z }));
    // raccourcis : saute le premier nœud s'il est derrière, et le dernier s'il nous éloigne
    if (pts.length > 1 && Math.hypot(pts[1].x - from.x, pts[1].z - from.z) < Math.hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z)) pts.shift();
    // salle de classe : on longe la rangée avant de s'asseoir
    if (W.seats && to.z < -38 && to.z > -52 && to.x > 186 && to.x < 210) pts.push({ x: 197.8, z: to.z });
    pts.push({ x: to.x, z: to.z });
    return pts;
  }
  // change d'activité : y aller à pied si le joueur peut le voir, sinon « téléportation » discrète
  _transition(n, e, dP, dCam) {
    const W = G.world, P = G.player, sp = W.spots[e[2]], pose = e[3];
    if (!sp) return;
    const finalPose = MOVE_MODES.includes(pose) || pose.startsWith('suit:') ? 'idle' : pose;
    const live = !this.first && !P.sleeping && G.mode !== 'menu';
    n.goto = null;
    if (pose === 'away') {
      if (n.hidden) return;
      if (!live || (dP > 40 && dCam > 60)) { n.hidden = true; return; }
      // part à pied jusqu'à l'avenue, puis disparaît (il est « parti »)
      const ex = this._nearestNode(n.pos.x, n.pos.z, (nd) => Math.abs(nd.z) < 7 && !nd.priv);
      const tgt = W.nav.nodes[ex];
      this.walkTo(n, { x: tgt.x + rand(-6, 6), z: tgt.z }, { pose: 'idle', done: () => { n.hidden = true; } });
      return;
    }
    const dSp = Math.hypot(sp.x - P.pos.x, sp.z - P.pos.z);
    n.home = e[2];
    if (n.hidden) {
      n.hidden = false;
      if (!live || dSp > 35) { n.place(sp.x, sp.z, sp.h ?? 0, finalPose); return; }
      // arrive depuis l'avenue, hors de la vue immédiate du joueur
      const N = W.nav.nodes; let best = -1, bd = 1e9;
      for (let k = 0; k < N.length; k++) { const nd = N[k]; if (nd.priv || Math.abs(nd.z) > 7) continue; const dp = Math.hypot(nd.x - P.pos.x, nd.z - P.pos.z); if (dp < 22) continue; const d = Math.hypot(nd.x - sp.x, nd.z - sp.z); if (d < bd) { bd = d; best = k; } }
      if (best < 0) { n.place(sp.x, sp.z, sp.h ?? 0, finalPose); return; }
      n.place(N[best].x, N[best].z, 0, 'idle');
    } else if (!live || (dP > 55 && dSp > 55)) { n.place(sp.x, sp.z, sp.h ?? 0, finalPose); return; }
    this.walkTo(n, sp, { h: sp.h ?? 0, pose: finalPose });
  }
  walkTo(n, to, o = {}) {
    const pts = this.path(n.pos, to);
    let len = 0, px = n.pos.x, pz = n.pos.z; for (const p of pts) { len += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; }
    n.goto = { pts, i: 0, x: to.x, z: to.z, h: o.h, pose: o.pose || 'idle', done: o.done, speed: o.speed || 1.45, limit: len / (o.speed || 1.45) * 1.6 + 12 };
  }
  // marche le long d'un chemin puis prend une pose
  _goto(n, dt) {
    const g = n.goto; g.t = (g.t || 0) + dt;
    if (!g.pts) g.pts = [{ x: g.x, z: g.z }], g.i = 0, g.limit = 40;
    const P = G.player, far = n.distP > 80 && !n.visible;
    const p = g.pts[g.i], dx = p.x - n.pos.x, dz = p.z - n.pos.z, d = Math.hypot(dx, dz);
    const last = g.i >= g.pts.length - 1;
    if (d < (last ? 0.3 : 0.7)) { if (!last) { g.i++; return; } }
    if ((last && d < 0.3) || g.t > g.limit || far) {
      n.goto = null; n.place(g.x, g.z, g.h ?? n.heading, g.pose || 'idle'); n.speed = 0; g.done?.(n); return;
    }
    const sp = g.speed || 1.45;
    n.pos.x += (dx / d) * Math.min(d, sp * dt); n.pos.z += (dz / d) * Math.min(d, sp * dt);
    resolveCircle(G.world, n.pos, 0.28, 0);
    n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 8, 0, 1)); n.speed = sp; n.pose = 'idle';
  }
  // conversations entre personnages proches
  _convos(dt) {
    for (let i = this.pending.length - 1; i >= 0; i--) { const q = this.pending[i]; q.t -= dt; if (q.t <= 0) { if (q.n.visible && !q.n.talking) G.ui.bubble(q.n, q.line, 3.2); this.pending.splice(i, 1); } }
    this.convoT -= dt; if (this.convoT > 0 || G.mode !== 'play') return;
    this.convoT = rand(9, 16);
    const P = G.player;
    const cands = this.list.filter((n) => n.visible && !n.hidden && n.distP < 18 && !n.talking && !n.goto && n.kind === 'named' && !n.id.startsWith('camarade'));
    for (const a of cands) for (const b of cands) {
      if (a === b) continue;
      const key = [a.id, b.id].sort().join('|'); const lines = CONVOS[key];
      if (!lines || Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > 4.5) continue;
      const pair = pick(lines), first = [a, b].sort((x, y) => (x.id < y.id ? -1 : 1));
      const A = key.split('|')[0] === first[0].id ? first[0] : first[1], B = A === a ? b : a;
      G.ui.bubble(A, pair[0], 3.2); this.pending.push({ t: 3.0, n: B, line: pair[1] });
      // ils se regardent
      A.heading = Math.atan2(B.pos.x - A.pos.x, B.pos.z - A.pos.z); if (!['sit', 'sleep', 'cook'].includes(B.pose)) B.heading = Math.atan2(A.pos.x - B.pos.x, A.pos.z - B.pos.z);
      return;
    }
  }
  // Orcia et Héla jouent à se courir après autour de leur grande sœur
  _play(n, dt) {
    const c = G.world.spots.jeuSoeurs; n.phase += dt * 1.7;
    const x = c.x + Math.cos(n.phase) * 1.8, z = c.z + Math.sin(n.phase) * 1.1;
    n.heading = Math.atan2(x - n.pos.x, z - n.pos.z); n.speed = Math.hypot(x - n.pos.x, z - n.pos.z) / Math.max(dt, 1e-3);
    n.pos.set(x, 0, z); n.pose = 'idle'; n.speed = Math.min(n.speed, 3.2);
  }
  // Piépié : se promène dans Massina, taquine, et vole parfois quelques pièces (rattrape-le !)
  _piepie(n, dt, dP) {
    const P = G.player, s = G.state;
    n.prankCd = (n.prankCd ?? 20) - dt;
    if (n.flee) {
      const f = n.flee; f.t -= dt;
      const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
      const sp = 5.3; n.pos.x += (dx / l) * sp * dt; n.pos.z += (dz / l) * sp * dt;
      // contourne les murs en glissant
      if (resolveCircle(G.world, n.pos, 0.3, 0)) { n.pos.x += (-dz / l) * sp * dt * f.dir; n.pos.z += (dx / l) * sp * dt * f.dir; }
      n.pos.x = clamp(n.pos.x, -125, 125); n.pos.z = clamp(n.pos.z, -85, 120);
      n.heading = Math.atan2(dx, dz); n.speed = sp; n.pose = 'idle';
      if (dP < 1.3 && !G.vehicles.driving) {
        n.flee = null; n.prankCd = 90; s.money += f.amount; s.stats.spent = Math.max(0, s.stats.spent - f.amount); G.economy.earn(100, 'Piépié te rend ton argent + 100 d\'excuses');
        G.ui.bubble(n, 'Pardon, pardon ! C\'était pour rire, tiens, 100 francs en plus !', 4); G.audio?.success();
        s.stats.force = Math.min(100, s.stats.force + 1); s.rel.piepie = (s.rel.piepie || 0) + 2; G.ui.toast(`Tu as rattrapé Piépié : ${f.amount + 100} FCFA récupérés.`, 'good');
      } else if (f.t <= 0 || dP > 60) {
        n.flee = null; n.prankCd = 120; G.ui.toast(`Piépié s'est échappé avec tes ${f.amount} FCFA… Il dit qu'il te les rendra « demain ».`, 'bad');
        s.flags.piepieDette = (s.flags.piepieDette || 0) + f.amount;
      }
      return;
    }
    this._walk(n, dt, false);
    if (n.pos.x > 125) { n.to = n.from; }
    if (dP < 1.4 && n.prankCd <= 0 && G.mode === 'play' && !G.vehicles.driving && !G.city?.riding) {
      n.prankCd = 60;
      if (s.money >= 100 && Math.random() < 0.6) {
        const amount = Math.min(300, Math.floor(s.money * 0.1 / 25) * 25 || 25);
        G.economy.spend(amount, 'Piépié t\'a piqué des pièces', true);
        n.flee = { t: 25, amount, dir: Math.random() < 0.5 ? 1 : -1 };
        G.ui.bubble(n, 'Hop ! Merci pour les pièces ! Attrape-moi si tu peux !', 3); G.audio?.tone(700, 0.15, 'square', 0.15, 0, null, 400);
        G.ui.toast(`Piépié t'a piqué ${amount} FCFA ! Cours et touche-le en moins de 25 s.`, 'bad');
      } else { G.ui.bubble(n, pick(['Bouh ! Je t\'ai fait peur !', 'Ta lacet est défait ! … Ha ha, non.', 'Tchip ! Tu marches comme un canard.']), 3); P.knock = Math.max(P.knock, 0.25); G.audio?.thud(); }
    }
  }
  _hitByPlayer(n, mv) {
    n.knocked = 3; G.audio?.thud(); G.cam?.shake(0.25, 0.3); mv.speed *= 0.4;
    G.state.stats.reputation = Math.max(-100, G.state.stats.reputation - 5);
    G.ui.bubble(n, 'Aïe ! Il m\'a renversé !', 3);
    const police = this.byId.mavoungou;
    if (police && Math.hypot(police.pos.x - n.pos.x, police.pos.z - n.pos.z) < 40) {
      G.audio?.whistle();
      const fine = Math.min(G.state.money, 2000);
      G.ui.bubble(police, fine > 0 ? 'Eh toi ! Amende pour conduite dangereuse !' : 'Eh toi ! Dernier avertissement !', 3.5);
      if (fine > 0) { G.economy.spend(fine, 'Amende — conduite dangereuse', true); G.ui.toast(`Le Sergent Mavoungou t'a mis une amende de ${fine} FCFA.`, 'bad'); }
      else G.ui.toast('Le Sergent Mavoungou t\'a averti : tu n\'as pas de quoi payer l\'amende.', 'bad');
    } else G.ui.toast('Tu as renversé un passant ! Ta réputation baisse.', 'bad');
  }
  nearest(p, r = 2.2, filter = () => true) {
    let best = null, bd = r;
    for (const n of this.list) { if (!n.visible || n.knocked > 0 || !filter(n)) continue; const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}
