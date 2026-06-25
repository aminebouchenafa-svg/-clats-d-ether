# ✦ Éclats d'Éther

> Une joute rituelle de cartes pour stabiliser les courants de magie pure —
> l'**Éther** — autour de votre clan.

Le monde est fait d'îles flottantes reliées par des courants d'Éther. Quatre
tribus ancestrales s'en disputent le flux pour faire prospérer leurs cités.
Posez vos **fragments**, invoquez les artefacts, et purifiez votre île avant
les autres.

> PWA sans dépendance (HTML/CSS/JS vanilla). 100 % hors-ligne, installable sur
> iPhone/Android. Aucune donnée envoyée en ligne.

## Les tribus

| Tribu | Élément | Tempérament |
|---|---|---|
| **Vent-d'Opal** | Ciel · Plume | Rapides, élégants |
| **Roc-de-Fer** | Terre · Pierre | Robustes, impénétrables |
| **Flammes-Bleues** | Feu · Esprit | Imprévisibles, destructeurs |
| **Profondeurs** | Eau · Racine | Mystérieux, équilibrés |

## Le deck — 54 fragments

- **40 Cartes de Résonance** : niveaux 1 → 10 pour chacune des 4 tribus.
- **14 Cartes d'Invocation** (artefacts puissants) :
  - **Brise** (×4) — change la direction du vent (le sens s'inverse).
  - **Convergence** (×6) — unit deux tribus : posez n'importe quelle carte et
    choisissez le courant.
  - **Éclipse** (×4) — stoppe le flux : le joueur suivant passe son tour.

## Les règles

À votre tour, posez une carte qui **résonne** avec le courant : même **tribu**
ou même **niveau de résonance**. Les invocations peuvent être posées à tout
moment. Si rien ne résonne, puisez un fragment dans l'Éther.

### Le scoring (le Rituel)

- Le **gagnant** d'une manche (main vidée) marque **0**.
- Les perdants comptent leurs fragments restants :
  - Résonances → leur **valeur faciale** (1 à 10 points).
  - Invocations → **20 points** chacune (artefacts lourds).
- **Grand Rituel** : terminer la manche en posant une **Éclipse** *double* le
  score de tous les autres clans. Risqué, mais peut clore la partie d'un coup.

La partie s'achève quand un clan dépasse l'objectif de points (200 par défaut).
Le clan au **score le plus bas** domine la joute.

## Lancer en local

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Sur iPhone : ouvrir l'URL dans Safari → Partager → « Sur l'écran d'accueil »
pour l'installer comme une app.

## Structure

```
index.html              # coquille de l'app + modales
manifest.webmanifest    # PWA
sw.js                   # service worker (hors-ligne)
css/styles.css          # thème parchemin sombre, reflets irisés, feuilles d'or
js/
  deck.js               # tribus, invocations, construction du deck, règle de résonance
  art.js                # emblèmes & glyphes (SVG)
  engine.js             # moteur de jeu : manche, tours, IA, scoring
  ui.js                 # rendu & interactions
  app.js                # amorçage + service worker
icons/                  # logo SVG + PNG (192 / 512 / 180)
```

## Direction artistique

Fond de parchemin sombre teinté de velours, voile irisé d'Éther en mouvement.
Typographie à empattements fins (*Cormorant Garamond*) et titres gravés
(*Cinzel*). Pas de néon : des **lueurs d'or et d'argent** comme des feuilles
d'or posées sur les détails. Chaque carte illustre un fragment de paysage de sa
tribu — une plume, un cristal, une flamme, une racine.
