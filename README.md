# Material 3 pour Thunderbird

Thème clair et sombre pour Thunderbird 153 (ESR) et versions suivantes.

## Installer

1. Dans Thunderbird : menu ☰ → Modules complémentaires et thèmes.
2. Roue dentée → Installer un module depuis un fichier, puis choisir un `.xpi` de `dist/`.
3. Dans la section Thèmes, activer « Material 3 – … ».

Le mode clair ou sombre suit celui du système.

## Changer la couleur

Il faut Node.js. Une seule couleur source suffit, la palette complète en découle :

    npm install
    node build.mjs "#00658E" Ocean     # crée dist/material3-ocean.xpi
    node build.mjs                     # recrée les 4 variantes (vide dist/ avant)

Les formes, espacements et composants se règlent dans `src/theme.css`.

## À savoir

- Le thème repose sur `theme_experiment`, qui cible les styles internes de
  Thunderbird. Une mise à jour majeure peut en décaler une partie.
- Le thème ne s'applique pas en mode contraste renforcé.
- Le contenu des messages et l'onglet Paramètres gardent leur style d'origine.

Police : Roboto Flex, licence SIL OFL 1.1 (`src/fonts/LICENSE.txt`).
