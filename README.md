# Plan de com Activation C1 · Saramba Manorina

Site du plan de communication d'activation C1 du projet Saramba Manorina (EAGER 2.1).
Aucun mot de passe : à l'ouverture, on choisit **Lecteur** ou **Administrateur**.

| Mode | Ce qu'on peut faire |
|---|---|
| **Lecteur** | Consulter la chronologie, la semaine, la synthèse (budget compris) et l'historique. Exporter en Excel. Aucune modification possible. |
| **Administrateur** | Tout ce que fait le lecteur, plus : modifier une action, cocher les diffusions réalisées, ajouter ou supprimer une action, changer les paramètres, restaurer une modification depuis l'historique. |

**Chaque modification demande une confirmation** (l'avant / après est affiché), puis entre dans l'**historique**
lors de la publication. Depuis l'historique, le bouton **Restaurer l'état d'avant** annule n'importe quelle
modification publiée (elle aussi après confirmation).

## Contenu du dossier

```
index.html          la page
data/plan.json      LE fichier du plan : actions, paramètres et historique
js/app.js           fonctionnement de l'outil
js/config.js        réglages (en général rien à changer)
css/style.css       charte Saramba Manorina
img/, fonts/        logos et polices
.nojekyll           fichier vide utile à GitHub Pages (à garder)
```

## 1. Mettre le site en ligne (une seule fois)

1. Sur github.com : **+** > **New repository**, nom `plan-com-c1`, **Public**, puis **Create repository**.
2. Sur la page du dépôt vide, cliquez **uploading an existing file**.
   Ouvrez le dossier décompressé, sélectionnez **tout son contenu** (Ctrl+A) et glissez-le dans la page
   (depuis Chrome ou Edge, pour garder les dossiers). Puis **Commit changes**.
   À la racine du dépôt, vous devez voir `css`, `data`, `fonts`, `img`, `js` et `index.html`.
3. **Settings** > **Pages** > Branch : **main** et **/ (root)** > **Save**.
4. Après 1 à 2 minutes, le site est à l'adresse `https://votre-compte.github.io/plan-com-c1/`
   (également affichée en haut de **Settings > Pages**).

## 2. Modifier le plan (administrateur)

1. Ouvrez le site, choisissez **Administrateur**.
2. Faites vos modifications. À chaque fois, une fenêtre montre l'avant / après : **Confirmer** ou **Annuler**.
   - Chronologie : 1 clic sur une case = prévue, 2 clics = réalisée ✓, 3 clics = retirée.
   - Cliquez un message pour modifier l'action (texte, canal, budget, semaines…), la dupliquer ou la supprimer.
   - **+ Action** pour en ajouter une, **Paramètres** pour les semaines, canaux, teams, piliers.
3. Les modifications confirmées s'affichent tout de suite sur votre écran, en pointillés orange,
   et dans la liste **À publier** (onglet Historique), où chacune peut encore être annulée.
4. Cliquez **Publier** : indiquez votre nom et un motif, puis **Télécharger plan.json**.
5. Cliquez **Ouvrir la page de dépôt sur GitHub**, glissez le fichier `plan.json`, laissez
   **Commit directly to the main branch** et cliquez **Commit changes**.
   En 1 à 2 minutes, tout le monde voit le nouveau plan et la ligne d'historique.

Pas d'accès au dépôt GitHub ? Envoyez `plan.json` à la personne qui le gère : elle le dépose.

## 3. Restaurer une modification

Onglet **Historique** (en administrateur) : sur l'entrée voulue, **Restaurer l'état d'avant**, puis **Confirmer**.
La restauration rejoint la liste « À publier » : publiez-la comme une modification normale.
Elle apparaît ensuite dans l'historique avec l'étiquette « Restauration » (et peut elle-même être restaurée).

En dernier recours, GitHub garde aussi chaque version du fichier : lien **Toutes les versions du fichier
sur GitHub** dans l'onglet Historique.

## Bon à savoir

- **Qui peut vraiment modifier ?** Tout le monde peut entrer en Administrateur, mais rien n'est publié
  sans déposer le fichier sur GitHub. Seules les personnes ayant accès au dépôt
  (**Settings > Collaborators**) peuvent publier.
- Les modifications non publiées restent dans le navigateur de l'appareil utilisé. Elles ne se voient
  pas sur un autre téléphone ou ordinateur tant qu'elles ne sont pas publiées.
- Publiez **une personne à la fois**. L'outil recharge toujours la dernière version publiée au moment
  de télécharger le fichier, donc deux administrateurs qui publient l'un après l'autre ne s'écrasent pas.
- Ouvrir `index.html` en double-cliquant sur l'ordinateur ne charge pas le plan : utilisez l'adresse en ligne.
- Le dépôt est public (obligatoire pour GitHub Pages gratuit) : tout le monde peut lire le plan et son budget.
