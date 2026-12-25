# Maître des éléments

Version : 1.0.0 (2026-12-25)

Aventure en monde ouvert à la 3e personne, dessin simple aux couleurs unies. Tu es Elian, apprenti veilleur de l'île d'Arven. Six éléments se combinent par deux, par trois ou plus : les sorts changent le décor (feu qui court dans l'herbe, eau gelée, sol creusé, courant dans les flaques) et le décor se répare seul.

- **État :** terminé et publié le 2026-12-23 sur https://yoannservices.github.io/maitre-des-elements/ (dépôt `yoannservices/maitre-des-elements`). Mis à jour le même jour : effets et sons des fusions, dégâts, points faibles des boss, salto, roue des éléments (C), Sans-Forme simplifié.
- **Histoire complète :** `docs/HISTOIRE.md`. **Plan et décisions :** `docs/PLAN.md`.

## Lancer

Serveur commun, depuis `Loisirs\` : `node prive/ville-claude/serveur.js --ouvrir`, puis http://localhost:5180/loisirs/maitre-des-elements/

## Contenu

- 54 sorts nommés : 18 à un élément (bref, maintenu, défense), 15 à deux, 20 à trois, 1 à six (Tornade originelle). À quatre ou cinq éléments : cataclysmes composés.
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
| Déplacement | Maj + élément |
| Verrouiller une cible | clic molette |
| Parler et agir, carte, grimoire, sanctuaire | F, M, B, R |
| Pause | Échap ou Tab |

Écart voulu avec les touches communes : A et E esquivent sur le côté, C ouvre la roue des éléments. Le choix d'éléments n'a pas de limite de temps et reste après le tir ; deux éléments ou plus donnent une fusion. Manette Xbox : table `PAD` de `src/input.js`.

## Fiche technique

- Three.js r186 par import map, modules ES, sans build. `assets/perf.js`, `quality.js`, `glb.js`, `loader.js`, `site.js`.
- `src/logic/` (sans `three`, testé en Node) : `spells.js` (sorts, `Caster` : choix par touche, tir, mana, recharges), `grid.js` (cases de 2 m : états, feu, foudre, réparation en 2 minutes), `combat.js` (monstres, faiblesses), `story.js` (étapes, quêtes, dialogues), `world.js` (relief, lieux, énigmes, camps, coffres), `save.js`.
- `src/world/` : terrain, lumière en deux tons (`paint.js`), plantes, ciel, lieux et énigmes. `src/actors/` : joueur, monstres, habitants. `src/fx/` : particules (`fx.js`), sorts (`cast.js`, une fonction `f_<forme>` par forme). `src/game/tale.js` : déroulé de l'histoire. `src/ui/ui.js` : menus et affichage.
- Caméra : derrière le joueur à 5,2 m (7,2 m en glisse ou en vol plané), décalée de 0,55 m à droite, rapprochée si un mur gêne, joueur masqué sous 1,1 m.
- Joueur (renforcé le 2026-12-23) : 200 points de vie (100 avant), +20 par rune de vie, 30 % de dégâts en moins de base, puis 6 % de moins par rune d'écorce (`G.recalc` et `G.runeMul` dans `main.js`).
- Dégâts sur les monstres : `FOE` dans `spells.js` les multiplie selon le nombre d'éléments (×1,7 à un, ×1,8 à deux, ×5 à trois, ×4,5 à quatre et cinq, ×5 à six). Les dégâts sur soi, le décor et les énigmes n'en dépendent pas. Une fusion à trois coûte 70 de mana (45 avant).
- Salto (`flip` dans `player.js`) : deux Espace en moins de 0,35 s avec une direction, une fois par saut, 0,5 s sans dégâts, environ 11 m. Pas après un saut de vent : Espace y sert à planer.
- Trajets (raccourcis le 2026-12-23) : course à 9,2 m/s, qui monte à 18 m/s en 1,5 s sans monstre alerté à moins de 45 m (`rt` dans `player.js`). Voyage par la carte vers les sanctuaires éveillés et vers celui le plus proche de chaque objectif (`G.canGo` dans `main.js`) : 224 m au plus entre un sanctuaire et une étape de l'histoire.
- Sauvegarde : `localStorage`, clés `maitre-elements.v1` (partie) et `maitre-elements.options`.
- Rendu direct sur la toile, sans passe finale (style simple demandé le 2026-12-23, l'aquarelle ralentissait le jeu). Un shader écrit à la main doit finir par `#include <colorspace_fragment>`, sinon ses couleurs sont trop sombres. `main.js` dessine tous les effets une fois au chargement pour éviter un blocage au premier sort.
- `src/fx/show.js` : mise en scène des fusions (cercles posés sur le relief, ondes, colonnes, dômes, hélices, signes), sans effet sur les dégâts. Formes créées au chargement et réutilisées. `src/fx/tex.js` : toutes les textures d'effets, dessinées par code au chargement.
- `src/audio.js` : `fuse`, `big`, `launch` et `pick` pour les fusions, avec écho de salle ; une note par élément (`NOTE`).
- Boules d'énergie : `b_<élément>` dans `cast.js` (effet à l'impact) ; les fusions de `THROWN` voyagent en boule puis s'ouvrent.
- DA : menus en grimoire, papier et encre, polices Alegreya et Alegreya Sans, accent rouge du repère.
- Modèles : `models/`, 69 fichiers CC0, crédits dans `public/web/assets/models/CREDITS.md`.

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

- `node test/logic.mjs` : 13 tests (roue, sorts, puissance par nombre d'éléments, choix des éléments, grille, feu, monstres, points faibles des boss, placement du monde).
- Images/s le 2026-12-23, après le passage au style simple. Radeon R7 M460 : 60 en combat contre 6 loups avec fusions, à pleine résolution, en Bas, Moyen et Haut ; 60 avec la Tornade originelle, résolution à 65 %. Intel UHD 620, en Moyen : 60 en courant dans le village, résolution de 75 à 90 % (avant : 41, résolution à 40 %). Quand le PC chauffe et ralentit, le jeu ralentit aussi.
- Nouveaux effets, le 2026-12-23, Radeon R7 M460, mode Auto, 1536×730 à 125 % : 59 à 60 avec les fusions à deux et à trois ; 60 avec la fusion à six sur deux passages, résolution de 60 à 85 %. Fusion à trois : 57 en Bas, 60 en Moyen et en Haut. Un premier passage, juste après quatre autres fusions, a donné 29 à 43. Le PC était chargé par d'autres programmes : la version d'avant tombait aussi à 21 au repos.
- Essayés par script : les 15 fusions à deux, les 20 à trois, deux cataclysmes et la fusion à six sans erreur ; chaque paire forte sur chaque boss (au moins 1,5 fois une paire neutre ; une fusion à trois enlève au plus 60 % environ de la vie d'un boss) ; le salto dans les quatre directions et avec de vraies touches.
- Roue des éléments : essayée avec de vraies touches et la souris, en marchant. Sans-Forme : combat joué par un robot qui tourne et tire un seul élément, 4 formes vues au lieu de 13 à 20, battu en 43 à 49 s au lieu de 94 à 133, 144 à 150 dégâts reçus au lieu de 648 à 1127.
- Joués par un robot de test dans Chrome, qui se téléporte et reste invincible : toute l'histoire, les 10 quêtes, les 18 énigmes, les 24 coffres, les 60 sorts, les 14 monstres et les 8 boss.
- Accès à pied calculé sur le relief : objectifs, quêtes, énigmes, coffres et sanctuaires sont joignables sans pouvoir (pente maximale 1,4), et on ressort de chaque arène. Les bâtiments et rochers ne sont pas dans ce calcul.
- Vraies touches et souris envoyées à Chrome : marche, saut, sorts, fusions, défense, déplacements, carte, grimoire, pause, capture de la souris.
- Pas testés : partie complète jouée à la main, équilibre ressenti, son écouté, manette réelle.

## Pièges

- Un sort posé au sol (pics) n'atteint pas un boss en vol : vérifier qu'une paire forte le touche vraiment avant de l'ajouter.
- `free()` dans `cast.js` : le lanceur n'est épargné par sa vague ou sa traînée que pendant 0,35 s. À garder pour tout nouveau sort qui part du joueur.
- `sp.n` est le nombre d'éléments d'un sort, `sp.cnt` le nombre de projectiles : ne pas les confondre.
- `resolve()` sert partout : ne pas recopier la table des sorts.
- Les énigmes veulent un terrain plat (dénivelé inférieur à 2,6 m sur 9 m) ; `test/logic.mjs` le vérifie.
- `perf.js` baisse la résolution pendant le chargement, elle remonte seule en une trentaine de secondes.
