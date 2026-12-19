# Sondages 2027 — premier tour

Version indépendante du tableau de bord de suivi des sondages présidentiels 2027.

L'interface reprend une présentation éditoriale inspirée de PrésiTracker ; le graphique, ses calculs et ses options sont ceux du projet original **Sondages 2027**.

## Fonctionnalités

- Moyenne par vague de sondage ou résultats bruts.
- Lissage et régression locale LOESS.
- Zoom, déplacement, interaction tactile et réglage des axes.
- Sélection des candidats, préréglages et classement Top N.
- Fusions et reports de voix.
- Filtres par candidats et instituts.
- Tableau de données et tableau récapitulatif.
- Événements politiques affichés sur le graphique.
- Import des sondages depuis Wikipédia par le script Python.

## Données

- `sondages_1er_tour_2027.csv` : hypothèses de sondages du premier tour.
- `evenements.csv` : événements politiques.
- `scripts/candidate_columns.json` : correspondance des noms de candidats.
- `scripts/update_sondages.py` : importateur Wikipédia.

## Mise à jour

Le workflow GitHub Actions `.github/workflows/actualiser-csv.yml` met les CSV à jour automatiquement et publie les changements dans ce dépôt.

## Publication GitHub Pages

Dans **Settings → Pages**, sélectionner **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.

## Crédits et indépendance

PrésiTracker : https://presitracker.fr/

Ce dépôt est un projet indépendant. Il n'est ni affilié à PrésiTracker ni présenté comme son site officiel. Les données de sondages de ce dépôt sont extraites par le script du projet depuis Wikipédia.
