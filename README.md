# Maître des éléments

Version : 1.2.0 (2026-12-25)

Aventure en monde ouvert à la 3e personne, dessin simple aux couleurs unies. Tu es Elian, apprenti veilleur de l'île d'Arven. Six éléments se combinent par deux, par trois ou plus : les sorts changent le décor (feu qui court dans l'herbe, eau gelée, sol creusé, courant dans les flaques) et le décor se répare seul.

- **État :** terminé et publié le 2026-12-23 sur https://yoannservices.github.io/maitre-des-elements/ (dépôt `yoannservices/maitre-des-elements`). Mis à jour le même jour : effets et sons des fusions, dégâts, points faibles des boss, salto, roue des éléments (C), Sans-Forme simplifié. Version 1.2.0 (cinématiques de fusion, icônes des éléments, dragons, vrais sons et cinq volumes, tirs et obsidienne redessinés) publiée le 2026-12-25.

## Lancer

En ligne : https://yoannservices.github.io/maitre-des-elements/. Sur un PC : `python -m http.server 8000` dans ce dossier, puis http://localhost:8000/ (les modules ne marchent pas en ouvrant `index.html` directement).


## Contenu

- 54 sorts nommés : 18 à un élément (bref, maintenu, défense), 15 à deux, 20 à trois, 1 à six (Tornade originelle). Les 21 fusions à quatre et cinq éléments ont aussi leur nom (`GRAND` dans `spells.js` : Genèse, Ragnarök, Fin des temps…) ; leur effet reste celui d'une fusion à trois renforcée.
- 57 fusions, 57 cinématiques : le joueur ne joue plus, il regarde. 3,6 s à deux éléments, 5 s à trois, 6,1 s à quatre, 7,1 s à cinq, 12,4 s à six.
- 9 zones, 14 monstres, 8 boss, 72 étapes d'histoire, 10 quêtes, 18 énigmes, 24 coffres, 9 sanctuaires, 56 camps.
- Jour et nuit, pluie, orage, neige, canicule ; événements (feu, orage, convoi attaqué).
- Les éléments et le nombre maximal d'éléments par fusion se débloquent avec l'histoire.

## Touches (AZERTY)

| Action | Touche |
|---|---|
| Bouger, courir, sauter | Z Q S D, Maj, Espace |
| Esquiver à gauche, à droite, en arrière | A, E, X |
| Salto d'esquive dans la direction tenue | Espace deux fois (Z, Q, S ou D tenu) |
| Choisir ou enlever Feu, Eau, Terre, Vent, Foudre, Glace | 1, 2, 3, 4, 5, 6 |
| Roue des éléments, temps ralenti : viser à la souris, clic pour en ajouter, relâcher pour valider | C gardé |
| Attaquer (garder : sort continu, ou fusion chargée) | clic gauche |
| Se défendre avec le dernier élément choisi | clic droit |
| Devenir le dragon d'un élément, 6 s de vol vers le regard | Maj + élément ; clic gauche pour cracher, même touche ou Espace pour redevenir humain |
| Verrouiller une cible | clic molette |
| Parler et agir, carte, grimoire, sanctuaire | F, M, B, R |
| Pause | Échap ou Tab |

Écart voulu avec les touches communes : A et E esquivent sur le côté, C ouvre la roue des éléments. Le choix d'éléments n'a pas de limite de temps et reste après le tir ; deux éléments ou plus donnent une fusion. Manette Xbox : table `PAD` de `src/input.js`.

## Fiche technique

- Three.js r186 par import map, modules ES, sans build. `assets/perf.js`, `quality.js`, `glb.js`, `loader.js`, `site.js`.
- `src/logic/` (sans `three`, testé en Node) : `spells.js` (sorts, `Caster` : choix par touche, tir, mana, recharges), `grid.js` (cases de 2 m : états, feu, foudre, réparation en 2 minutes), `combat.js` (monstres, faiblesses), `story.js` (étapes, quêtes, dialogues), `world.js` (relief, lieux, énigmes, camps, coffres), `save.js`.
- `src/world/` : terrain, lumière en deux tons (`paint.js`), plantes, ciel, lieux et énigmes. `src/actors/` : joueur, monstres, habitants. `src/fx/` : particules (`fx.js`), sorts (`cast.js`, une fonction `f_<forme>` par forme). `src/game/tale.js` : déroulé de l'histoire. `src/ui/ui.js` : menus et affichage.
- Caméra : derrière le joueur à 5,2 m (11 m en dragon), décalée de 0,55 m à droite, rapprochée si un mur gêne, joueur masqué sous 1,1 m.
- Joueur (renforcé le 2026-12-23) : 200 points de vie (100 avant), +20 par rune de vie, 30 % de dégâts en moins de base, puis 6 % de moins par rune d'écorce (`G.recalc` et `G.runeMul` dans `main.js`).
- Dégâts sur les monstres : `FOE` dans `spells.js` les multiplie selon le nombre d'éléments (×1,7 à un, ×1,8 à deux, ×5 à trois, ×4,5 à quatre et cinq, ×5 à six). Les dégâts sur soi, le décor et les énigmes n'en dépendent pas. Une fusion à trois coûte 70 de mana (45 avant).
- Salto (`flip` dans `player.js`) : deux Espace en moins de 0,35 s avec une direction, une fois par saut, 0,5 s sans dégâts, environ 11 m.
- Trajets (raccourcis le 2026-12-23) : course à 9,2 m/s, qui monte à 18 m/s en 1,5 s sans monstre alerté à moins de 45 m (`rt` dans `player.js`). Voyage par la carte vers les sanctuaires éveillés et vers celui le plus proche de chaque objectif (`G.canGo` dans `main.js`) : 224 m au plus entre un sanctuaire et une étape de l'histoire.
- Sauvegarde : `localStorage`, clés `maitre-elements.v1` (partie) et `maitre-elements.options`.
- Rendu direct sur la toile, sans passe finale (style simple demandé le 2026-12-23, l'aquarelle ralentissait le jeu). Un shader écrit à la main doit finir par `#include <colorspace_fragment>`, sinon ses couleurs sont trop sombres. `main.js` dessine tous les effets une fois au chargement pour éviter un blocage au premier sort.
- `src/fx/show.js` : mise en scène des fusions (cercles posés sur le relief, ondes, colonnes, dômes, hélices, signes), sans effet sur les dégâts. Formes créées au chargement et réutilisées. `src/fx/tex.js` : toutes les textures d'effets, dessinées par code au chargement.
- Cinématiques de fusion : `src/fx/fusion.js` (déroulé commun et caméra ; durées, tailles et distances dans `TEMPO`), `src/fx/energy.js` (boules, astres, anneaux, traînées et voile, en shaders), `src/fx/rites/` (une naissance par fusion : `duo.js`, `trio.js`, `grand.js`, `six.js` ; formes communes dans `formes.js`, détails par paire et mode d'emploi dans `pairs.js`). Pendant une cinématique, `G.cine` est rempli : le monde tourne à 4 %, le joueur est invulnérable, l'affichage est caché. Le vrai sort part à la fin, avec ses dégâts habituels.
- Éclairs et rayons : rubans lumineux face à la caméra (`fx.zap`, `fx.line`), 1100 morceaux par image.
- Icônes des éléments : `src/ui/icones.js`, peintes point par point au chargement (0,5 s environ), utilisées partout par `sign()` : barre, roue, grimoire, boss. La barre montre l'icône, le nom et la touche ; au-dessus, les éléments choisis s'additionnent.
- `src/audio.js` : `shot`, `rise` et `core` pour les cinématiques ; `fuse`, `big`, `launch` et `pick` pour les fusions, avec écho de salle ; une note par élément (`NOTE`).
- Dragons : réglages dans `DRAGON`, `MOVES` et `BREATH` de `spells.js` (6 s, puis 9 s de recharge commune aux six, comptée au retour), vol dans `soar` de `player.js`, forme dans `src/fx/dragon.js` (corps en tube qui suit le chemin parcouru, `LOOK` change la silhouette). `Caster.land()` est la seule sortie : temps écoulé, touche, mort, voyage, `cast.clear()`, scène d'histoire. Aucun dégât de chute au retour. En vol, ni défense, ni esquive, ni fusion, ni carte ; étourdissement et gel n'arrêtent pas le dragon.
- Sons : enregistrements libres dans `sons/` (80 fichiers `.ogg`, 1,6 Mo environ, sources et licences dans `sons/CREDITS.md`), listés dans `REC` et `LOOP` de `audio.js` ; un fichier absent laisse la place au son calculé. Cinq volumes dans le menu : général, sorts et combats, environnement, musique, interface. Niveaux de chaque son : `LV`.
- Tirs et obsidienne : `fx.E` est une petite réserve de formes de `energy.js`, à part de celle des fusions. `orb` (boule), `ruban` (traînée), `eclat` (impact) et `jet` (souffle continu) dans `cast.js` ; lame `lame` dans `fx.js`, verre `obsi` dans `tex.js`.
- Boules d'énergie : `b_<élément>` dans `cast.js` (effet à l'impact) ; les fusions de `THROWN` voyagent en boule puis s'ouvrent.
- DA : menus en grimoire, papier et encre, polices Alegreya et Alegreya Sans, accent rouge du repère.
- Modèles : `models/`, 69 fichiers CC0, crédits : https://yoannservices.github.io/assets/models/CREDITS.md.

## Boss : points faibles et résistances

Affichés sous la barre de vie du boss. Une paire compte dès que la fusion contient les deux éléments ; à trois éléments et plus, son bonus est adouci (racine carrée), sinon une seule fusion tue un boss. Les PV des boss, sauf le Titan, ont été relevés le 2026-12-23 pour la même raison. Table : `BOSSES` dans `combat.js`.

| Boss | Faible | Paire la plus forte | Résiste |
|---|---|---|---|
| Grand Cerf | Feu | Feu + Eau | Terre |
| Titan de Grès | Eau | Eau + Vent, Feu + Eau | Terre, Feu |
| Reine des Rapaces | Terre, Glace | Feu + Terre | Vent, Eau |
| Murène des Marées | Foudre, Glace | Terre + Vent | Eau, Feu |
| Mammouth Fêlé | Feu | Feu + Terre | Glace, Eau |
| Bélier-Tonnerre | Terre | Eau + Terre | Foudre (le soigne), Vent |
| Salamandre Mère | Eau, Glace | Eau + Glace | Feu (la soigne), Terre |
| Sans-Forme | change avec sa forme (`COUNTER`) | change avec sa forme (`PAIR`) | sa forme du moment |

Sans-Forme (simplifié le 2026-12-23, Yoann le trouvait trop compliqué) : il change de forme toutes les 16 s, puis 11,5 s en fin de combat (avant : 9 s puis 5 s), et reste sonné 1,6 s à chaque changement. Un seul bon élément suffit (×2,5), même mêlé à d'autres. Pauses entre ses attaques ×1,5, 20 de dégâts de base (26 avant), 3200 PV. La roue cercle d'or le meilleur choix contre tout boss (`bestVs` dans `combat.js`).

## Tests

- `node test/logic.mjs` : 16 tests (dragons, volumes, fichiers de sons et leurs crédits, roue, sorts, puissance par nombre d'éléments, choix des éléments, grille, feu, monstres, points faibles des boss, placement du monde).
- Images/s le 2026-12-23, après le passage au style simple. Radeon R7 M460 : 60 en combat contre 6 loups avec fusions, à pleine résolution, en Bas, Moyen et Haut ; 60 avec la Tornade originelle, résolution à 65 %. Intel UHD 620, en Moyen : 60 en courant dans le village, résolution de 75 à 90 % (avant : 41, résolution à 40 %). Quand le PC chauffe et ralentit, le jeu ralentit aussi.
- Nouveaux effets, le 2026-12-23, Radeon R7 M460, mode Auto, 1536×730 à 125 % : 59 à 60 avec les fusions à deux et à trois ; 60 avec la fusion à six sur deux passages, résolution de 60 à 85 %. Fusion à trois : 57 en Bas, 60 en Moyen et en Haut. Un premier passage, juste après quatre autres fusions, a donné 29 à 43. Le PC était chargé par d'autres programmes : la version d'avant tombait aussi à 21 au repos.
- Essayés par script : les 15 fusions à deux, les 20 à trois, deux cataclysmes et la fusion à six sans erreur ; chaque paire forte sur chaque boss (au moins 1,5 fois une paire neutre ; une fusion à trois enlève au plus 60 % environ de la vie d'un boss) ; le salto dans les quatre directions et avec de vraies touches.
- Roue des éléments : essayée avec de vraies touches et la souris, en marchant. Sans-Forme : combat joué par un robot qui tourne et tire un seul élément, 4 formes vues au lieu de 13 à 20, battu en 43 à 49 s au lieu de 94 à 133, 144 à 150 dégâts reçus au lieu de 648 à 1127.
- Joués par un robot de test dans Chrome, qui se téléporte et reste invincible : toute l'histoire, les 10 quêtes, les 18 énigmes, les 24 coffres, les 60 sorts, les 14 monstres et les 8 boss.
- Accès à pied calculé sur le relief : objectifs, quêtes, énigmes, coffres et sanctuaires sont joignables sans pouvoir (pente maximale 1,4), et on ressort de chaque arène. Les bâtiments et rochers ne sont pas dans ce calcul.
- Vraies touches et souris envoyées à Chrome : marche, saut, sorts, fusions, défense, déplacements, carte, grimoire, pause, capture de la souris.
- Cinématiques, le 2026-12-25, par script dans Chrome : les 57 jouées sans erreur, réserves de rochers, cristaux et formes d'énergie jamais dépassées (cercles, dômes et colonnes de `show.js` non comptés), images de chacune regardées ; aussi en l'air, dans l'eau, contre un mur, sur un boss en vol, avec pause et retour au sanctuaire au milieu, en mode calme, et une avec de vraies touches et un vrai clic. Contre un mur, la caméra de la fusion à six traverse le décor une demi-seconde environ. Radeon R7 M460, 1382×657 : 6 à 7 ms par image, 10 ms dans 95 % des cas. Intel UHD 620 : pas mesuré.
- Version 1.2.0, le 2026-12-25, par script dans Chrome : six dragons (touches, plafond, piqué, mur, bord du monde, Œil, mort en vol, retour sans dégâts de chute), dégâts au contact et au souffle, six boules, éclats d'obsidienne, grêle, rayon ; volumes à zéro vraiment muets et réglages enregistrés. Radeon R7 M460, 1536×730 : 9 à 10 ms par image en médiane avec les dragons de feu, d'eau et de terre, les boules, l'obsidienne et la grêle (8,4 au repos), 95 % des images sous 17 ms ; fusions FTVOG et FETVOG : 6,5 et 6,3 ms, comme en 1.1.0. L'histoire et les quêtes n'ont pas été rejouées en entier avec les dragons.
- Pas testés : partie complète jouée à la main, équilibre ressenti, son écouté, manette réelle.

## Pièges

- Formes d'énergie et d'effets : réserves fixes, redessinées à chaque image. Réserve pleine = forme absente, sans message. Tailles dans `energy.js` (`mk`) et `fx.js`.
- `G.later` lancé pendant une cinématique compte en temps réel ; lancé avant, il est ralenti avec le monde.
- Un sort posé au sol (pics) n'atteint pas un boss en vol : vérifier qu'une paire forte le touche vraiment avant de l'ajouter.
- `free()` dans `cast.js` : le lanceur n'est épargné par sa vague ou sa traînée que pendant 0,35 s. À garder pour tout nouveau sort qui part du joueur.
- `sp.n` est le nombre d'éléments d'un sort, `sp.cnt` le nombre de projectiles : ne pas les confondre.
- `resolve()` sert partout : ne pas recopier la table des sorts.
- Les énigmes veulent un terrain plat (dénivelé inférieur à 2,6 m sur 9 m) ; `test/logic.mjs` le vérifie.
- Nouveau fichier dans `sons/` : l'ajouter à `REC` ou `LOOP` (`audio.js`) et à `sons/CREDITS.md`, licence libre ou CC-BY seulement ; le test le vérifie.
- `perf.js` baisse la résolution pendant le chargement, elle remonte seule en une trentaine de secondes.
