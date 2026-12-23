# Maître des éléments

Aventure en monde ouvert à la 3e personne, dessin simple aux couleurs unies. Tu es Elian, apprenti veilleur de l'île d'Arven. Six éléments se combinent par deux, par trois ou plus : les sorts changent le décor (feu qui court dans l'herbe, eau gelée, sol creusé, courant dans les flaques) et le décor se répare seul.

- **État :** terminé et publié le 2026-12-23 sur https://yoannservices.github.io/maitre-des-elements/ (dépôt `yoannservices/maitre-des-elements`).
- **Histoire complète :** `docs/HISTOIRE.md`. **Plan et décisions :** `docs/PLAN.md`.

## Lancer

Serveur commun, depuis `Loisirs\` : `node ville-claude/serveur.js --ouvrir`, puis http://localhost:5180/loisirs/maitre-des-elements/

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
| Choisir ou enlever Feu, Eau, Terre, Vent, Foudre, Glace | 1, 2, 3, 4, 5, 6 |
| Attaquer (garder : sort continu, ou fusion chargée) | clic gauche |
| Se défendre avec le dernier élément choisi | clic droit |
| Déplacement | Maj + élément |
| Verrouiller une cible | clic molette |
| Parler et agir, carte, grimoire, sanctuaire | F, M, B, R |
| Pause | Échap ou Tab |

Écart voulu avec les touches communes : A et E esquivent sur le côté, C ne fait rien. Le choix d'éléments n'a pas de limite de temps et reste après le tir ; deux éléments ou plus donnent une fusion. Manette Xbox : table `PAD` de `src/input.js`.

## Fiche technique

- Three.js r186 par import map, modules ES, sans build. `assets/perf.js`, `quality.js`, `glb.js`, `loader.js`, `site.js`.
- `src/logic/` (sans `three`, testé en Node) : `spells.js` (sorts, `Caster` : choix par touche, tir, mana, recharges), `grid.js` (cases de 2 m : états, feu, foudre, réparation en 2 minutes), `combat.js` (monstres, faiblesses), `story.js` (étapes, quêtes, dialogues), `world.js` (relief, lieux, énigmes, camps, coffres), `save.js`.
- `src/world/` : terrain, lumière en deux tons (`paint.js`), plantes, ciel, lieux et énigmes. `src/actors/` : joueur, monstres, habitants. `src/fx/` : particules (`fx.js`), sorts (`cast.js`, une fonction `f_<forme>` par forme). `src/game/tale.js` : déroulé de l'histoire. `src/ui/ui.js` : menus et affichage.
- Caméra : derrière le joueur à 5,2 m (7,2 m en glisse ou en vol plané), décalée de 0,55 m à droite, rapprochée si un mur gêne, joueur masqué sous 1,1 m.
- Joueur (renforcé le 2026-12-23) : 200 points de vie (100 avant), +20 par rune de vie, 30 % de dégâts en moins de base, puis 6 % de moins par rune d'écorce (`G.recalc` et `G.runeMul` dans `main.js`).
- Trajets (raccourcis le 2026-12-23) : course à 9,2 m/s, qui monte à 18 m/s en 1,5 s sans monstre alerté à moins de 45 m (`rt` dans `player.js`). Voyage par la carte vers les sanctuaires éveillés et vers celui le plus proche de chaque objectif (`G.canGo` dans `main.js`) : 224 m au plus entre un sanctuaire et une étape de l'histoire.
- Sauvegarde : `localStorage`, clés `maitre-elements.v1` (partie) et `maitre-elements.options`.
- Rendu direct sur la toile, sans passe finale (style simple demandé le 2026-12-23, l'aquarelle ralentissait le jeu). Un shader écrit à la main doit finir par `#include <colorspace_fragment>`, sinon ses couleurs sont trop sombres. `main.js` dessine tous les effets une fois au chargement pour éviter un blocage au premier sort.
- Boules d'énergie : `b_<élément>` dans `cast.js` (effet à l'impact) ; les fusions de `THROWN` voyagent en boule puis s'ouvrent.
- DA : menus en grimoire, papier et encre, polices Alegreya et Alegreya Sans, accent rouge du repère.
- Modèles : `models/`, 69 fichiers CC0, crédits dans `web/assets/models/CREDITS.md`.

## Tests

- `node test/logic.mjs` : 10 tests (sorts, choix des éléments, grille, feu, monstres, placement du monde).
- Images/s le 2026-12-23, après le passage au style simple. Radeon R7 M460 : 60 en combat contre 6 loups avec fusions, à pleine résolution, en Bas, Moyen et Haut ; 60 avec la Tornade originelle, résolution à 65 %. Intel UHD 620, en Moyen : 60 en courant dans le village, résolution de 75 à 90 % (avant : 41, résolution à 40 %). Quand le PC chauffe et ralentit, le jeu ralentit aussi.
- Joués par un robot de test dans Chrome, qui se téléporte et reste invincible : toute l'histoire, les 10 quêtes, les 18 énigmes, les 24 coffres, les 60 sorts, les 14 monstres et les 8 boss.
- Accès à pied calculé sur le relief : objectifs, quêtes, énigmes, coffres et sanctuaires sont joignables sans pouvoir (pente maximale 1,4), et on ressort de chaque arène. Les bâtiments et rochers ne sont pas dans ce calcul.
- Vraies touches et souris envoyées à Chrome : marche, saut, sorts, fusions, défense, déplacements, carte, grimoire, pause, capture de la souris.
- Pas testés : partie complète jouée à la main, équilibre ressenti, son écouté, manette réelle.

## Pièges

- `free()` dans `cast.js` : le lanceur n'est épargné par sa vague ou sa traînée que pendant 0,35 s. À garder pour tout nouveau sort qui part du joueur.
- `sp.n` est le nombre d'éléments d'un sort, `sp.cnt` le nombre de projectiles : ne pas les confondre.
- `resolve()` sert partout : ne pas recopier la table des sorts.
- Les énigmes veulent un terrain plat (dénivelé inférieur à 2,6 m sur 9 m) ; `test/logic.mjs` le vérifie.
- `perf.js` baisse la résolution pendant le chargement, elle remonte seule en une trentaine de secondes.
