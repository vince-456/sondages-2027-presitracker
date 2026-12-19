# Sondages 2027 — premier tour

Version indépendante du tableau de bord de suivi des sondages présidentiels 2027.

L’interface reprend une présentation éditoriale inspirée de PrésiTracker. Le graphique principal, ses calculs et ses options restent ceux du projet original **Sondages 2027**.

## Graphique et options conservés

- Moyenne par vague de sondage ou résultats bruts.
- Lissage et régression locale LOESS.
- Zoom, déplacement, interaction tactile et réglage des axes.
- Sélection des candidats, préréglages et classement Top N.
- Fusions et reports de voix.
- Filtres par candidats et instituts.
- Tableau de données et tableau récapitulatif.
- Événements politiques affichés sur le graphique.

## Sections complémentaires

- Rejeu chronologique des vagues, sans projection des valeurs.
- Nombre de sondages recensés par mois.
- Archive interactive des enquêtes et de leurs hypothèses.
- Chronologie des événements politiques.
- Liens vers les outils originaux de PrésiTracker pour les modules qui demandent un modèle ou des archives historiques distinctes (qualification, simulations, duels et comparaison des élections).

Les indices de qualification, simulations de résultats et projections de PrésiTracker ne sont pas recalculés dans ce projet : ils ne sont donc pas remplacés par des estimations non vérifiées.

## Données

- `sondages_1er_tour_2027.csv` : hypothèses de sondages du premier tour.
- `evenements.csv` : événements politiques.
- `scripts/candidate_columns.json` : correspondance des noms de candidats.
- `scripts/update_sondages.py` : importateur Wikipédia.
- `site-sections.js` et `site-sections.css` : sections secondaires.

## Mise à jour

Le workflow GitHub Actions `.github/workflows/actualiser-csv.yml` met les CSV à jour automatiquement toutes les 30 minutes et publie les changements dans ce dépôt.

## Publication GitHub Pages

Dans **Settings → Pages**, sélectionner **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.

## Crédits et indépendance

PrésiTracker : https://presitracker.fr/

Ce dépôt est un projet indépendant. Il n’est ni affilié à PrésiTracker ni présenté comme son site officiel. Les données de sondages de ce dépôt sont extraites par le script du projet depuis Wikipédia.
