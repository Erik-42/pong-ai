# Plan de développement Easy-Novels V2

Feuille de route pour la migration vers React + PouchDB sur la branche `easy-novels-V2`.

_Dernière mise à jour (analyse du dépôt et du code) : 17 avril 2026._

---

## 1. Structure du projet (React + Vite)

```
web-novelist-app/
├── client/                      # Application React (Vite)
│   ├── public/
│   ├── src/
│   │   ├── components/          # Composants React
│   │   │   ├── App/
│   │   │   ├── Layout/
│   │   │   │   ├── Sidebar/
│   │   │   │   ├── Navbar/
│   │   │   │   └── Topbar/
│   │   │   ├── Library/
│   │   │   ├── Outline/
│   │   │   ├── Writing/
│   │   │   ├── Organize/
│   │   │   ├── Schedule/
│   │   │   ├── Notes/
│   │   │   ├── Documents/
│   │   │   └── DataExchange/     # Modales import/export
│   │   ├── hooks/                # useProject, usePouch, etc.
│   │   ├── services/             # Accès données & logique métier
│   │   │   ├── db/               # PouchDB + schéma
│   │   │   ├   ├── pouch.js
│   │   │   │   ├── schema.js     # Types & helpers
│   │   │   │   └── syncCouch.js  # Sync CouchDB (réplication PouchDB)
│   │   │   ├── importParser.js   # .docx, .txt, .md → chapitres
│   │   │   ├── exportGenerator.js # → .md, .docx, .pdf, .html
│   │   │   └── auth.js           # JWT (Phase 4)
│   │   ├── contexts/             # React context (auth, theme, current project)
│   │   ├── styles/               # Global + thèmes (clair, sombre, sépia)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── PLAN-V2.md               # Ce fichier
├── assets/                      # Partagé (images, etc.)
└── README.md
```

---

## 2. Schéma de données PouchDB

Un seul base locale `easy-novels` (ou une par projet plus tard si besoin). Documents typés par `type`.

### 2.1 Document principal : Projet (roman)

```json
{
  "_id": "project_abc123",
  "type": "project",
  "title": "Mon Premier Roman",
  "status": "draft",
  "createdAt": "2024-01-15T10:00:00.000Z",
  "updatedAt": "2024-01-20T14:30:00.000Z",
  "stats": {
    "wordGoal": 50000,
    "deadline": "2024-12-31",
    "lastEditedSceneId": "scene_xyz"
  },
  "structure": ["section_act1", "section_ch1", "section_ch2"],
  "outlineCategoryIds": ["cat_perso", "cat_lieux", "cat_intrigues"]
}
```

### 2.2 Structure (actes / chapitres / sections)

```json
{
  "_id": "section_xyz",
  "type": "section",
  "projectId": "project_abc123",
  "sectionType": "act",
  "title": "Acte I",
  "order": 0,
  "childIds": ["section_ch1", "section_ch2"]
}
```

```json
{
  "_id": "section_ch1",
  "type": "section",
  "projectId": "project_abc123",
  "sectionType": "chapter",
  "title": "Chapitre 1",
  "order": 0,
  "parentId": "section_act1",
  "sceneIds": ["scene_001", "scene_002"]
}
```

### 2.3 Scènes (manuscrit)

```json
{
  "_id": "scene_001",
  "type": "scene",
  "projectId": "project_abc123",
  "sectionId": "section_ch1",
  "title": "Ouverture",
  "content": "<p>Il faisait nuit...</p>",
  "wordCount": 1250,
  "status": "revised",
  "order": 0,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2.4 Esquisse (fiches)

```json
{
  "_id": "outline_category_1",
  "type": "outlineCategory",
  "projectId": "project_abc123",
  "name": "Personnages",
  "order": 0,
  "itemIds": ["outline_item_1", "outline_item_2"]
}
```

```json
{
  "_id": "outline_item_1",
  "type": "outlineItem",
  "projectId": "project_abc123",
  "categoryId": "outline_category_1",
  "title": "Marie",
  "summary": "Héroïne, 28 ans.",
  "linkedSceneIds": ["scene_001"],
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2.5 Notes

```json
{
  "_id": "note_001",
  "type": "note",
  "projectId": "project_abc123",
  "title": "Idée fin",
  "content": "...",
  "tags": ["fin", "twist"],
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2.6 Documents sources

Pour éviter de surcharger PouchDB, on stocke uniquement les **métadonnées** ; les fichiers lourds vont dans un stockage **SQLite côté serveur** (via API de blobStorage) — Phase 32.

```json
{
  "_id": "document_001",
  "type": "document",
  "projectId": "project_abc123",
  "title": "Carte du monde",
  "documentType": "image",
  "mimeType": "image/png",
  "storageKey": "blob_abc123",
  "url": null,
  "createdAt": "..."
}
```

```json
{
  "_id": "document_002",
  "type": "document",
  "projectId": "project_abc123",
  "title": "Article Wikipédia",
  "documentType": "link",
  "url": "https://...",
  "storageKey": null,
  "createdAt": "..."
}
```

### 2.7 Comptes utilisateur (Phase 4)

```json
{
  "_id": "user_settings",
  "type": "userSettings",
  "currentProjectId": "project_abc123",
  "theme": "dark",
  "sidebarCollapsed": false
}
```

---

## 3. Phase 1 : Migration (détail des tâches)

### Étape 1.1 — Environnement

- [x] Créer l’app Vite + React dans `client/` : `npm create vite@latest client -- --template react`.
- [x] Installer les dépendances de base : `pouchdb`, `react-router-dom`.
- [x] Configurer BEM + CSS global ; charte **thème global** (`theme.css` : variables `--theme-*`, modes dark / light / dark-black / sepia, alignement visuel type accueil or-crème).
- [x] Vérifier que `npm run dev` et `npm run build` fonctionnent.

### Étape 1.2 — PouchDB et schéma

- [x] Créer `src/services/db/pouch.js` : initialisation PouchDB (base locale `easy-novels`).
- [x] Créer `src/services/db/schema.js` : constantes `DOC_TYPES`, `PROJECT_STATUS`, `SCENE_STATUS`, helpers `createProjectPayload()`, `createSectionPayload()`, `createScenePayload()`, etc.
- [x] Synchro CouchDB : réplication PouchDB ↔ CouchDB configurable (Paramètres) ; voir aussi § 32 / § 33.

### Étape 1.3 — Routing et layout de base

- [x] Mettre en place React Router : `/`, `/dashboard`, `/library`, `/import`, `/settings`, `/account`, `/help`, `/book/:projectId/:view?` (vues roman : `outline`, `writing`, `organize`, `schedule`, `notes`, `documents`, `summaries`, `analyze`, `revisions`, `trame`, `export`, `import`, `print`, `save`, `compile`, etc. — voir `BookView.jsx`).
- [x] Composant `Layout` : Sidebar, barre de menus (MenuBar), zone de contenu.
- [x] Sidebar : liens Accueil, Dashboard global, Bibliothèque + vues livre (Esquisser, Écrire, Organiser, Programmer, Trame, Notes, Documents, Résumés, Analyse, Révisions, Compilation — autres entrées via menu : Export, Import, Impression, Enregistrer).

### Étape 1.4 — Bibliothèque

- [x] Page Bibliothèque : liste des projets (requête PouchDB `type === 'project'`).
- [x] Création / édition / suppression de projet (titre, statut) avec mise à jour PouchDB.
- [x] Carte de projet enrichie (titre, sous-titre, série/genre/licence, statut).
- [x] **Invité (non connecté)** : en-tête avec « Se connecter » (`library__btn`) et « Créer un compte » (`library__btn library__btn--primary`) vers `/account`, tooltips dédiés.

### Étape 1.5 — Données “projet courant”

- [x] Context `CurrentProject` : projet sélectionné + chargement des données liées.
- [x] Hook `useOutline(projectId)` : catégories + fiches d’esquisse (Personnages, Lieux, Événements, etc.).
- [x] Hook `useWriting(projectId)` : sections (chapitres) + scènes, CRUD complet et calcul du `wordCount` total.

### Étape 1.6 — Module Esquisser (migration V1 → V2)

- [x] Catégories d’esquisse : CRUD + ordre (outlineCategory).
- [x] Fiches : CRUD (outlineItem), éditeur titre + synopsis.
- [x] Vue Esquisser par sous-modules (Général, Personnages, Lieux, Événements, catégories personnalisées).
- [x] Lien fiches ↔ scènes (détail) :
  - [x] Champ `linkedSceneIds` sur les fiches : édition dans Esquisser (sélecteur de scènes) (OutlineCategory + Personnages/Lieux/Événements).
  - [x] UX : afficher les scènes liées sur la fiche ; depuis une scène, afficher les fiches liées et permettre d’ajouter/retirer des liens.
  - [x] Maintenance : si une scène est supprimée, retirer son id de tous les `linkedSceneIds` (nettoyage auto dans `useWriting`) + robustesse UI si des ids obsolètes subsistent.
  - [x] Cas « fiche supprimée » : rien à nettoyer côté scènes (liaisons dérivées côté lecture) ; UX vérifiée.

### Étape 1.7 — Sauvegarde automatique (fondation)

- [x] Sauvegarde automatique des scènes via `updateScene` (déclenchée après un debounce dans le composant Éditeur).
- [ ] Étendre la sauvegarde auto (détail) :
  - [x] Fiches d’esquisse (outlineItem) : debounce sur champs (titre/synopsis et champs personnalisés) via `updateItem`.
  - [x] Notes : debounce dans le module Notes.
  - [x] Paramètres projet (outlineGeneral, stats) : debounce dans les écrans concernés (Général, Programmer/Schedule).
  - [x] Métadonnées documents : debounce à l’édition (titre/type/url) dans l’éditeur.
  - [x] Vérifier perf et conflits : debounce \(400ms\), pas de double écriture sur les mêmes champs ; éviter d’écrire pendant un upload de fichier.

---

## 4. Phase 2 — Éditeur & Dashboard projet

### 4.1 — Module Écrire

- [x] Intégration de Quill (react-quill) dans le module Écrire.
- [x] Mode focus (interface épurée sans sidebar).
- [x] Compteur de mots temps réel (scène + total projet).
- [x] Statuts de scène : À faire, Premier jet, Révisé, Terminé (enum `SCENE_STATUS`).
- [x] Sauvegarde automatique du contenu Quill vers le document `scene` dans PouchDB (via `updateScene`).
- [x] Étendre les éléments structurels du manuscrit (au-delà chapitres/scènes) :
  - [x] Actes (Acte I, II…) + hiérarchie Actes → Chapitres → Scènes (si activée).
  - [x] Prologue / Épilogue (éléments spéciaux, positionnables).
  - [x] Sections / Interludes / Parties (éléments “non chapitre” utiles selon le roman).
  - [x] Définir des types (`sectionType`) et leurs règles d’affichage/export/compilation.
- [x] **Notes de bas de page** (références vers fiches Esquisser, notes, documents) : insertion depuis l’éditeur Quill, section HTML dédiée, service `client/src/services/writing/footnotes.js` (normalisation à l’ouverture / à l’insertion).
- [x] **Correctif avr. 2026 — titre « Notes de bas de page »** : après passage Quill, le titre pouvait être un `<p>`, séparé par des blocs vides ou enveloppé avec la `<ol>` ; la normalisation ne le détectait pas et **réinsérait un `<h4>` en boucle** (effet visible au changement de module). Corrigé en reconnaissant le même libellé sur **`h4` ou `p`**, en ignorant les espacements Quill vides et en **remontant les conteneurs** jusqu’à `section[data-writing-footnotes="1"]`, avec fusion / dédoublonnage des titres adjacents.
- [x] **UX Écrire (responsive / fiches liées)** : barre latérale `writing__sidebar` adaptée mobile (priorité zone éditeur) ; sélecteur de fiches liées (`LinkedOutlineItemsPicker`) avec affichage conditionnel des puces / retirer-lien (centrage croix, masquage hors survol-focalisation).

### 4.2 — Dashboard global

- [x] Vue `/dashboard` : résumé de tous les romans (nombre total, en cours, terminés).
- [x] Liste « Reprendre l’écriture » : accès direct à la vue Écrire du projet.
- [x] Accès au **Dashboard par roman** via clic sur un roman.
- [x] **Invité (non connecté)** : message + CTA « Se connecter » (`dashboard__cta`) et « Créer un compte » (`library__btn library__btn--primary`, styles bibliothèque importés) vers `/account`.

### 4.3 — Dashboard par roman

- [x] Route dédiée `/book/:projectId/dashboard`.
- [x] Carte « Mon avancement » : objectif total, mots écrits, deadline, progression %, lien vers module Programmer.
- [x] Graphique burn‑up (Recharts LineChart) : progression cumulée vers l’objectif.
- [x] Histogramme quotidien (Recharts BarChart) : mots écrits par jour.
- [x] Donut des statuts de scènes (Recharts PieChart) : répartition TODO / Premier jet / Révisé / Terminé.
- [x] Carte « Dossier de travail » : aperçu des personnages principaux + structure (chapitres / scènes), liens rapides vers Esquisser et Organiser.

---

## 5. Phase 3 — Organisation

- [x] Gestion hiérarchique Chapitres > Scènes dans le module Organiser (composant `Organize`).
- [x] Drag & Drop (@dnd-kit) pour réorganiser chapitres et scènes.
- [x] Mise à jour des champs `structure` (projet) et `sceneIds` (section) dans PouchDB après réordonnancement.
- [x] Actions d’édition dans Organiser :
  - [x] **Fusionner** (chapitres/scènes) : fusionner 2 éléments adjacents (conserver l’ordre, concaténer titres/contenus selon règles).
  - [x] **Scinder** : scinder une scène ou un chapitre en 2 éléments (à partir d’une sélection ou d’un séparateur).
  - [x] **Diviser au curseur** : depuis l’éditeur (Écrire), créer une nouvelle scène à la position du curseur et mettre à jour la structure dans Organiser.
  - [x] UX : menu contextuel + raccourcis + confirmations (si perte possible).
  - [x] Données : mise à jour `sceneIds`/`structure`, recalcul `wordCount`, gestion des liens (notes/documents/trame) lors d’une fusion/scission.
- [x] Actes (hiérarchie Actes > Chapitres) : optionnel, à ajouter si besoin.

---

## 6. Conventions & Qualité code (BEM, composants, CSS)

- [x] **BEM** : nommage des classes en Block\_\_Element--Modifier partout (audit + corrections ciblées).
- [x] **Composants réutilisables** : éviter le couplage CSS/JS entre composants (ex: `SectionEditor` séparé de `SceneEditor`).
- [x] **CSS co-localisé** : les fichiers CSS d’un composant sont dans le dossier de ce composant (ex: `Library/Library.css`).
- [x] **Noms de fichiers** : nom du fichier aligné sur le composant (ex: `SectionEditor/SectionEditor.jsx`, `SectionEditor/SectionEditor.css`).
- [x] **Contrôle continu** : ajout d’un check de conventions `npm run lint:conventions` + documentation dans le README.

---

## 7. Module Programmer (Schedule) — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Gérer objectif de mots, deadline et jalons pour un roman (données dans `project.stats`).
  - [x] Afficher la progression (objectif / réalisé) et un planning simple (deadline, étapes).
- [x] UI :
  - [x] Route `/book/:projectId/schedule` (sous-vue livre : `schedule`).
  - [x] Formulaire / édition : objectif mots, date limite, jalons (titre + date).
  - [x] Affichage : stats (mots écrits, reste à écrire, jours restants, rythme conseillé) + liste des jalons.
- [x] Données :
  - [x] `project.stats.milestones` : `[{ id, label, date }]`.
  - [x] Sauvegarde auto (debounce) des champs modifiés.
- [x] Lien avec le dashboard roman : le dashboard affiche objectif/deadline/progression + lien vers Programmer.

---

## 8. Qualité produit transverse — **MVP livré** (extensions documentées)

Documentation détaillée : `docs/QUALITE-PRODUIT.md`. Historique de scènes (spec + stub) : `docs/HISTORIQUE-SCENES.md`, `client/src/services/history/sceneHistory.js`.

- [x] **Tests** :
  - [x] Stratégie : **Vitest** intégré à Vite (`npm run test` / `test:watch` dans `client/`).
  - [x] Couverture initiale (unitaire) : `schema.js` (payloads, sections, documents), `localDatabaseBackup.js` (validation / strip méta).
  - [ ] Extension : mocks PouchDB + tests de `pouch.js` ; tests hooks (`useWriting`, `useOutline`, `useNotes`) ; intégration RTL.
  - [ ] Optionnel : e2e (Playwright / Cypress) sur parcours critiques (login, créer roman, écrire).
- [x] **Accessibilité** :
  - [x] **Lien d’évitement** « Aller au contenu principal » → `#main-content` sur `<main>` (Layout).
  - [x] `<main id="main-content" tabIndex={-1}>` pour cible de focus après saut.
  - [x] Checklist manuelle et rappels WCAG dans `docs/QUALITE-PRODUIT.md` (Tab, lecteur d’écran, contrastes thème).
  - [ ] Audit formel WCAG 2.2 AA sur toutes les vues (à planifier).
  - [ ] ARIA / éditeur Quill : revue ciblée (zones de texte riches, barres d’outils).
- [x] **Performance** :
  - [x] **Notes** : pagination par lots (affichage par paquets + « Afficher plus ») pour limiter le DOM sur longues listes.
  - [x] Éditeur : debounce sauvegarde (déjà en place) ; recommandations re-renders dans `docs/QUALITE-PRODUIT.md`.
  - [ ] Gros romans : virtualisation liste de scènes (Écrire / Organiser) si > ~200 scènes ; indexation recherche offline avancée.
  - [ ] Export / compilation : barres de progression et découpage tâches (worker) si mesures utilisateurs le justifient.
- [x] **Sauvegarde / backup & restauration** :
  - [x] Export **JSON** de tous les documents PouchDB (`allDocs`) — **Paramètres → Données** (`BackupRestoreSection`).
  - [x] Import / **remplacement** de la base locale après double confirmation ; `destroyDb` + `bulkDocs` ; message **recharger la page**.
  - [x] Limite documentée : **blobs serveur** (images fichiers) non inclus dans le JSON — métadonnées `document` seulement.
  - [ ] Optionnel : export séparé des blobs via API backend ; diagnostic / réparation de base corrompue.
- [x] **Historique / versions (optionnel)** :
  - [x] **Spécification** : `docs/HISTORIQUE-SCENES.md` (périmètre, stockage, UI cible).
  - [x] **Stub code** : `sceneHistory.js` (`appendSceneContentSnapshot`, plafond d’entrées) — **non branché UI**.
  - [ ] Livraison produit : panneau versions dans l’éditeur de scène + persistance via `updateScene`.

---

## 9. Module Notes — **livré (MVP)**

- [x] Schéma PouchDB : type `note`, champs `projectId`, `title`, `content`, `tags`, `createdAt`, `updatedAt` (voir § 2.5).
- [x] Hook ou service : CRUD notes par projet (création, lecture, mise à jour, suppression).
- [x] Vue Notes : liste des notes du projet, filtre par tag, création / édition / suppression.
- [x] Lien depuis le dashboard roman (bouton « Ajouter une Note Rapide » → module Notes).
- [x] Sauvegarde automatique (debounce) du contenu des notes.

---

## 10. Module Documents — **livré (MVP)**

- [x] Schéma PouchDB : type `document`, métadonnées uniquement (`projectId`, `title`, `documentType`, `mimeType`, `storageKey`, `url`, etc. — voir § 2.6).
- [x] Vue Documents : liste des documents du projet (liens, références, métadonnées de fichiers).
- [x] CRUD documents : ajout (lien URL ou métadonnée fichier), édition titre/type, suppression.
  - [x] Stockage binaire : remplacer IndexedDB par **SQLite côté serveur** via API `blobStorage` (upload, prévisualisation, téléchargement, suppression).
  - [x] (Phase 32) Mettre en place le backend (Node) + endpoints de blobs (POST/GET/DELETE).

---

## 11. Module Export — **livré (MVP)**

- [x] Définir le périmètre d’export d’un roman :
  - [x] Métadonnées : titre, sous-titre, auteur, série, genre, license, couverture (référence).
  - [x] Structure : chapitres / scènes + ordre.
  - [x] Contenu : texte des scènes (Quill → rendu export), statuts, compteur de mots.
  - [x] Notes : titres + contenu + tags (optionnel dans l’export).
- [x] UI Export depuis le roman :
  - [x] Entrée dans le dashboard roman et dans un onglet « Export ».
  - [x] Sélecteur de format + options (inclure notes, inclure couverture, inclure page de titre, statuts/compteurs).
  - [x] Prévisualisation rapide + bouton « Télécharger ».
- [x] Formats (minimum viable) :
  - [x] `.txt` : export linéaire (chapitres/scènes), sans mise en forme.
  - [x] `.md` : export Markdown (titres, séparateurs, meta en en-tête).
  - [x] `.docx` : export Word (titres, styles, sauts).
  - [x] `.pdf` : export mise en page avec page de titre optionnelle.
- [x] Conversion du contenu Quill :
  - [x] Normaliser la source HTML → pipeline commun.
  - [x] Gérer gras/italique/titres/listes/citations (MVP).
  - [x] Gestion des retours à la ligne et séparateurs scène/chapitre.
- [x] Génération et téléchargement :
  - [x] Génération côté client (offline-first) : création d’un Blob + download (filename basé sur titre).
  - [x] Gestion des gros projets (état de génération côté UI ; libs chargées à la demande).
- [x] Qualité & tests :
  - [x] Exports stables côté client via pipeline commun.
  - [x] Tests manuels : lint, build, prévisualisation et génération des formats principaux.

---

## 12. Module Import — **livré (MVP)**

- [x] Définir les sources d’import (MVP) :
  - [x] `.md` : import Markdown (titres = chapitres/scènes selon règles).
  - [x] `.txt` : import linéaire (séparateurs explicites).
  - [ ] (Optionnel) `.docx` : import via extraction de texte + titres (plus tard).
- [x] Règles de parsing (à documenter) :
  - [x] Mapping titres → chapitres (ex: `# Chapitre 1`) et sous‑titres → scènes (ex: `## Scène 1`).
  - [x] Détection des séparateurs de scènes (ex: `---`, `***`) pour `.txt`.
  - [x] Normalisation : suppression espaces, gestion accents/ponctuation.
- [x] UI Import :
  - [x] Entrée dans la bibliothèque (« Importer un roman ») et dans un roman (import dans un projet existant).
  - [x] Choix : créer un **nouveau** projet ou importer **dans** un projet existant.
  - [x] Option “aperçu” : nombre de chapitres/scènes détectés + échantillon.
- [x] Création des données PouchDB :
  - [x] Créer `project` + `sections` + `scenes` avec ordre cohérent.
  - [x] Importer le contenu scène en HTML compatible Quill (MVP : HTML simple).
  - [x] Initialiser statuts (par défaut `todo`) + compteurs (`wordCount` recalculé).
- [x] Gestion des erreurs et conflits :
  - [x] Validation (fichier vide, taille max, encodage/format).
  - [x] Reporting clair (erreurs de fichier + warnings de parsing dans l’aperçu).
  - [x] Si import dans un projet existant : stratégie (ajout à la fin / remplacement).
- [x] Qualité & tests :
  - [x] Jeux d’essai couverts manuellement : `.md` simple, `.txt` avec séparateurs, compilation/lint/build.
  - [x] Vérifier que l’Organiser et l’Éditeur affichent correctement la structure importée.

---

## 13. Module Impression — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Imprimer un roman avec une mise en page propre.
  - [x] Préserver une typographie lisible (titres, paragraphes, sauts) et une pagination.
- [x] Périmètre d’impression :
  - [x] Tout le roman (tous chapitres/scènes).
  - [x] Chapitre(s) sélectionné(s).
  - [x] Scène(s) sélectionnée(s).
  - [x] (Optionnel) inclure notes / annexes (notes du projet).
- [x] Options d’impression :
  - [x] Page de titre (titre, auteur, date).
  - [x] Table des matières simple (optionnel).
  - [x] En-têtes/pieds de page : titre / nom chapitre (placeholder) / pagination.
  - [x] Format papier (A4/Lettre), marges, interligne.
- [x] Technique :
  - [x] Vue « Aperçu impression » (HTML) dédiée avec CSS print (`@media print`).
  - [x] Bouton « Imprimer » (API navigateur : `window.print()` ; aperçu sans iframe sandbox problématique).
  - [x] Conversion Quill → HTML imprimable (MVP : contenu HTML Quill rendu tel quel + filtrage / sanitization).
- [ ] Qualité & tests (dette / validation manuelle) :
  - [ ] Vérifier rendu Chrome/Firefox (et export PDF via impression).
  - [ ] Tests : roman court/long, accents, sauts de page entre chapitres.

---

## 14. Module Thème — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Permettre à l’utilisateur de choisir un thème global (clair / sombre).
  - [x] Conserver le choix entre sessions (persistance).
- [x] UI & UX :
  - [x] Emplacement : menu Affichage + page Paramètres (accessible depuis toutes les vues).
  - [x] Toggle clair/sombre + aperçu immédiat.
  - [x] Option Suivre le système (prefers-color-scheme).
  - [x] Thèmes additionnels : **sépia** et **noir** (`dark-black`), sélectionnables avec clair/sombre dans Paramètres.
- [x] Technique :
  - [x] Thématisation via variables CSS (`client/src/theme.css` : `[data-theme="dark"]`, `light`, `dark-black`, `sepia` ; tokens `--theme-bg`, `--theme-text`, `--theme-accent`, `--theme-on-accent`, `--theme-chart`, scrollbars).
  - [x] Hook centralisé `useUiSettings()` : `theme`, `setTheme` + application au `document.documentElement` dans `Layout`.
  - [x] Persistance : `userSettings_global` dans PouchDB.
  - [x] **Harmonisation UI** : adoption large des variables `--theme-*` sur les vues et composants (accueil, bibliothèque, dashboard, barre de menus, layout, formulaires) pour cohérence avec la charte **nuit / or / crème** (remplacement progressif des anciennes teintes type indigo/ardoise là où c’est pertinent).
- [x] Accessibilité & qualité :
  - [x] Contraste visé (WCAG) via variables `--theme-*`.
  - [ ] Tests rapides sur vues clés : Bibliothèque, Dashboard, Écrire, Organiser, Notes, Documents (recette manuelle après chaque extension de thème).
- [ ] Extension — **Thème WCAG “malvoyance”** :
  - [ ] Objectif : proposer un thème **très haute lisibilité** pour personnes malvoyantes (au-delà du thème clair/sombre).
  - [ ] Spécification : viser **WCAG 2.2 AA minimum** (AAA si possible) sur textes, icônes, bordures et états d’interaction.
  - [ ] UI : option dédiée dans Paramètres → Apparence (ex. `Thème : WCAG (malvoyance)`), avec aperçu.
  - [ ] Tokens CSS dédiés : contraste renforcé, fonds unis, bordures plus visibles, liens/sélections plus marqués, tailles de police minimales, spacing accru.
  - [ ] Focus & clavier : `:focus-visible` systématique très visible (outline + offset), hover/focus non ambigus.
  - [ ] Composants critiques : menus, formulaires, modales, listes, badges de statut, graphiques (axes/labels), éditeur (Quill) et panneaux latéraux.
  - [ ] Tests : audit manuel + tests automatisés (axe/lighthouse) sur les vues principales.

---

## 15. Module Enregistrement du roman — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Permettre à l’utilisateur de choisir **où enregistrer** un roman sur son appareil.
  - [x] Proposer une option “tout inclure” (structure + scènes + notes + documents + images associées).
- [x] UX :
  - [x] Entrée depuis une vue roman (navigation latérale : `Enregistrer`).
  - [x] Choix du mode : enregistrer en **dossier** (si API dispo) ou en **archive** `.zip`.
  - [x] Options :
    - [x] Inclure notes (oui/non).
    - [x] Inclure documents (oui/non).
    - [x] Inclure images (couverture, 4e, documents images) (oui/non).
    - [x] Inclure un `README.md` (structure + date + version).
  - [x] Indicateur de progression + gestion des erreurs (permissions, espace disque).
- [x] Format & structure de sortie (proposition) :
  - [x] `metadata.json` (projet, auteur, book, stats, dates).
  - [x] `chapters/01-.../scenes/001-...` (un fichier par scène en `.md`).
  - [x] `notes/` (un fichier par note).
  - [x] `assets/` (couvertures + images de documents), avec noms stables.
  - [x] `documents/` (métadonnées + fichiers si exportables).
- [x] Technique :
  - [x] Utiliser l’API File System Access (si dispo) pour choisir dossier/fichier.
  - [x] Fallback : téléchargement d’une archive `.zip` via Blob.
  - [x] Normaliser les noms de fichiers (slug + index) + gérer les caractères spéciaux.
  - [x] Garantir la cohérence offline-first (tout provient de PouchDB + IndexedDB `blobStorage`).
- [ ] Qualité & tests :
  - [ ] Tests : roman avec beaucoup de scènes + images, roman sans images.
  - [ ] Vérifier réouverture sur OS différents (noms de fichiers, encodage UTF‑8).

---

## 16. Module Recherche — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Rechercher dans **un roman** (scènes + notes).
  - [x] Rechercher dans **tous les romans** (titres, scènes, notes).
  - [x] Rechercher dans **tous les documents** de l’application (documents du module Documents + métadonnées).
- [x] UX :
  - [x] Barre de recherche globale (modal) + raccourci clavier `Ctrl+K` et menu Fichier « Rechercher… ».
  - [x] Filtre de scope : roman courant / tous les romans / documents.
  - [x] Filtres : type (scène / note / document).
  - [x] Résultats groupés par projet + extrait (snippet).
  - [x] Navigation : clic → ouvre la scène/note/document au bon endroit.
- [ ] Indexation & performance (offline-first) :
  - [x] Requête PouchDB à la demande (pas d’index persistant pour le MVP).
  - [ ] (Optionnel) Index persistant ou mise à jour incrémentale via `db.changes()`.
  - [x] Debounce sur la saisie pour limiter les requêtes.
- [x] Algorithmes (MVP) :
  - [x] Recherche “contient” insensible à la casse + normalisation accents.
  - [ ] (Optionnel) fuzzy search pour titres (plus tard).
- [ ] Qualité & tests :
  - [ ] Cas : accents, apostrophes, guillemets, mots composés, gros roman.
  - [x] Navigation cohérente (state openSceneId / openNoteId / openDocumentId).

---

## 17. Module Correcteur orthographique & Dictionnaire — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Détecter les fautes d’orthographe dans l’éditeur (scènes + notes).
  - [x] Proposer des suggestions de correction (menu natif navigateur).
  - [x] Ajouter un dictionnaire personnel (mots ajoutés par l’utilisateur).
- [x] UX :
  - [x] Soulignement des mots (orthographe) via navigateur + suggestions au clic droit natif.
  - [x] Ajout au dictionnaire depuis la selection (Scenes / Notes) + panneau Dictionnaire (liste + suppression).
  - [x] Options : activer/desactiver, langue (FR par defaut), tolerance (noms propres).
- [x] Technique :
  - [x] Integration Quill + textarea Notes sans injecter de balises dans le contenu sauvegarde.
  - [x] Mode offline-first : correcteur natif local du navigateur/OS (sans service distant).
  - [x] Stockage du dictionnaire : `userSettings_global` (PouchDB) ; option par projet plus tard.
  - [x] Performance : aucune passe d'analyse lourde, persistance du contenu deja debouncee.
- [ ] Qualite & tests :
  - [ ] Cas : apostrophes, traits d'union, mots composes, guillemets, accents.
  - [ ] Verifier que la sauvegarde Quill reste intacte (pas de balises parasites).

---

## 18. Module Aide & Onboarding (MVP livré)

- [x] Objectifs (MVP) :
  - [x] Aider l’utilisateur à comprendre rapidement les modules (Bibliothèque, Écrire, Organiser, Notes, Documents).
  - [x] Réduire la friction (raccourcis, explications contextuelles, premiers pas).
- [x] Contenu :
  - [x] Page “Aide” (guide + FAQ structurée + exemples copiables) accessible depuis le menu.
  - [x] Guide “Première utilisation” : créer un roman → esquisser → écrire → organiser → notes/documents.
  - [x] Liste des raccourcis clavier (ex : focus mode, recherche, navigation).
  - [x] Glossaire : statut de scène, outline, fiche, documents, mode Focus, dictionnaire personnel.
- [x] **FAQ** :
  - [x] **Objectif** : **FAQ structurée** (thèmes + recherche) pour les questions récurrentes.
  - [x] **Contenu** : questions / réponses par **thèmes** (compte, synchro CouchDB, édition, import/export, révisions, recherche & analyse, UI, etc.) — `faqContent.js`.
  - [x] **UX** : sommaire avec ancres, **accordéons**, **recherche plein texte** (`HelpFaq`, `FaqAccordionItem`).
  - [x] **Accès** : page `/help` + table des matières + pied de page.
  - [x] **Technique** : composants BEM réutilisables, données hors UI (`faqContent.js`).
  - [x] **Accessibilité** : titres hiérarchisés, `aria-expanded` / `aria-controls`, clavier Entrée / Espace sur les déclencheurs.
- [x] UX :
  - [x] Tooltips / infobulles sur actions clés (icônes, boutons critiques) — **livré via §28 (module dédié)**.
  - [x] Bandeau onboarding première visite (désactivable via Compris, persistant userSettings) — rappel « Roman exemple ».
  - [x] Lien “Besoin d’aide ?” dans les écrans vides (empty states).
- [x] Technique :
  - [x] Contenu intégré en JS (offline) ; Markdown/JSON optionnel plus tard.
  - [x] Flag “onboarding terminé” dans `userSettings`.
- [x] Qualité :
  - [x] Copier/coller d’exemples (titres, fragment HTML) : blocs `<pre>` avec retour à la ligne et débordement géré (`HelpCopyExamples`).
- [x] **Roman exemple** :
  - [x] **Seed PouchDB** : `seedExampleNovel.js` — chapitre, 3 scènes (HTML), fiches (personnages, lieux, événement, arc), notes, `outlineGeneral` (titre, sous-titre, série, genre…).
  - [x] Objectif : découverte sans partir de zéro ; lien avec le guide et les démos.
  - [x] Intégration : bouton **« Roman exemple »** (Bibliothèque : barre d’actions + état vide) ; idempotence si le titre existe déjà.
  - [x] Contenu : texte court en français, fiction originale de démo, sans droits tiers.

---

## 19. Module Git — Push vers GitHub/GitLab — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Pousser un roman (et tout son contenu) vers un dépôt **GitHub** ou **GitLab**.
  - [x] Inclure : structure (chapitres/scènes), contenu des scènes, notes, documents, images (couvertures, assets).
  - [x] Implémentation **MVP** : API HTTP **GitHub / GitLab** depuis le client (`gitSyncService.js` : blobs, trees, commits) — pas de binaire `git` ni **simple-git** dans le navigateur.
- [x] UX :
  - [x] Entrée depuis la vue **Enregistrer** du roman : synchronisation GitHub/GitLab (token, branche, push/pull).
  - [x] Configuration : hôte (GitHub/GitLab), dépôt, branche, token PAT.
  - [x] Options : inclure notes, documents, images ; progression et messages d’erreur.
  - [x] Actions : Push, Pull (snapshot), modale de conflit (`GitSyncConflictModal`).
- [x] Format côté dépôt :
  - [x] Structure de fichiers alignée sur le module Enregistrement (metadata, chapitres/scènes, notes, assets).
  - [x] Fichiers texte (`.md` / `.json`) + binaires (images) via API Git.
- [x] Technique :
  - [x] Client : `fetch` vers API GitHub/GitLab + état par projet dans PouchDB (`gitSyncSettings_*`, `gitSyncState_*`).
  - [ ] **simple-git** (ou git CLI) : réservé à une **évolution** (worker Node, Electron, ou tâche serveur) si besoin de vrai dépôt git local.
  - [x] Sécurité : token saisi par l’utilisateur ; ne pas committer de secrets dans le dépôt roman.
- [ ] Qualité & tests :
  - [ ] Tests automatisés : push initial + incrémental (mocks API).
  - [ ] Dépôts privés/publics : validation manuelle étendue ; **Git LFS** optionnel plus tard.

---

## 20. Module Compilation — Version finale du roman (MVP livré)

- [x] Objectifs (MVP) :
  - [x] Compiler le roman complet en un document “final” à partir des scènes + structure (réutilisation du modèle d’export PouchDB).
  - [x] Intégrer les couvertures **1re / 4e** (URLs Esquisse générale) en DOCX et dans l’aperçu HTML / PDF raster.
  - [x] Sortie **éditable `.docx`** et sortie **lecture `.pdf`** (html2canvas + jsPDF) + **impression navigateur** depuis la **même source HTML**.
- [x] Périmètre (MVP) :
  - [x] Page de titre : titre, sous-titre, auteur, date de génération, **version** (saisie utilisateur), série / genre.
  - [x] Couverture en début ; quatrième de couverture en fin (optionnel).
  - [x] Table des matières (HTML avec ancres ; DOCX liste sans numéro de page).
  - [x] Corps : chapitres → scènes, séparateur « \* \* \* » optionnel, **sauts de page entre chapitres** (DOCX + `@media print` HTML).
  - [x] Annexes : **notes** du projet (option).
- [x] Options (MVP) :
  - [x] Filtre par **statut de scène** (toutes / exclure À faire / révisé+terminé / terminé seul).
  - [x] Style aperçu & PDF : police (CSS), taille (pt), interligne ; **marges (mm)** réglables (aperçu / impression + DOCX).
  - [x] En-têtes / pieds : **impression** — en-tête optionnel (titre du roman ou titre de chapitre via `string-set`, support navigateur variable) + pied de page numéro de page (`@page`) ; **DOCX** — pied de page « page / total » (défaut) + en-tête titre du roman (option), première page différente si page de titre.
  - [ ] Images dans le corps des scènes : **hors MVP** (même limite que l’export DOCX classique).
- [x] Technique :
  - [x] Pipeline : HTML Quill → `loadExportModel` + filtre → `buildCompilationDocumentHtml` + `buildCompilationDocxBlob` / `buildCompilationPdfBlob`.
  - [x] **100 % client** (offline-first), pas de service Node.
  - [x] PDF : message utilisateur sur les **gros manuscrits** ; `requestAnimationFrame` entre étapes ; DOCX recommandé pour réédition.
- [x] Qualité & tests :
  - [x] Tests Vitest : filtre d’arbre / statuts (`compilationTree.test.js`), options & styles (`compilationOptions.test.js`, `compilationHtml.test.js`).
  - [ ] Tests manuels étendus : roman très long, nombreuses images de couverture, ré-import Word (dette).

---

## 21. Module Settings — Paramètres de l’application — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Centraliser les réglages globaux de l’app (UI, éditeur, thème).
  - [x] Rendre les choix persistants et cohérents sur toutes les vues.
- [x] Périmètre (exemples de réglages) :
  - [x] Apparence : thème (clair/sombre/système).
  - [x] Éditeur : mode focus par défaut, affichage compteur mots.
  - [x] Éditeur : largeur, auto‑save (on/off + délai).
  - [x] Langue : FR (et préparation i18n si besoin).
  - [x] Recherche : options (accent-insensible, surlignage, scope par défaut).
  - [x] Correcteur : activer/désactiver, langue, dictionnaire perso (page Paramètres).
  - [x] Données : export/import paramètres, reset, diagnostics (taille DB / blobs).
- [x] UX :
  - [x] Page « Paramètres » **uniquement** via menu **Édition** → Paramètres (`/settings`, onglets app + synchro + raccourcis, sans onglet Compte).
  - [x] Page « Compte » **uniquement** via menu **Compte** en barre principale (`/account` : connexion / inscription / déconnexion).
  - [x] Sections (Apparence, Éditeur, correcteur, synchro, raccourcis, etc.) dans les paramètres app.
  - [x] Bouton “Restaurer valeurs par défaut” + confirmation (paramètres app uniquement).
- [x] Technique :
  - [x] Stockage dans `userSettings` (PouchDB) document `userSettings_global` (theme, editor, ui).
  - [x] API interne (contexte `useUiSettings`) : `setTheme`, `setEditor`, `resetAllSettings`, `persistRoot`.
  - [x] Appliquer les settings via `data-theme` sur `<html>`, context React, et options des composants.
- [ ] Qualité & tests :
  - [ ] Tests : persistance, reset, compatibilité après mise à jour (migration).

---

## 22. Module Affichage & Focus (masquage des modules) — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Permettre de **masquer/afficher** certains modules selon les préférences utilisateur.
  - [x] Proposer un mode **“Focus écriture (Zen)”** : masquer menu + sidebar dans `/writing`.
  - [x] Supporter un masquage **partiel** (ex: masquer Notes mais garder Documents).
- [x] UX :
  - [x] Commande “Focus écriture (Zen)” dans le menu Affichage + raccourci `Ctrl+Shift+F`.
  - [x] Menu “Affichage” : toggles par module (Recherche, Notes, Documents, Organiser, Programmer, Résumés).
  - [x] Menu “Affichage” : **modes utiles à un écrivain** (MVP partiel) :
    - [x] **Zen** : texte seul (menu/sidebar masqués), largeur max réglable (Paramètres), fond apaisé optionnel.
    - [x] **Plan latéral** : colonne structure masquable dans Écrire (bouton Liste / Focus) + option « Mode focus par défaut » (Paramètres → Éditeur).
    - [ ] **Split** : écran partagé (plan / notes / document) + éditeur (plus tard).
    - [ ] **Statistiques** : panneau discret (mots, objectifs, temps — optionnel).
    - [ ] **Lecture** : mode lecture dédié (plus tard).
    - [ ] **Pagination** : découpage visuel « pages » (optionnel).
  - [x] Comportement : conserver l’état (module masqué = disparaît de la sidebar ; un accès via URL affiche un message “module masqué”).
  - [x] Option “Réinitialiser l’affichage” (retour valeurs par défaut).
- [x] Technique :
  - [x] Stockage dans `userSettings` : `ui.hiddenModules` + `ui.focusWriting`.
  - [x] Application sur : `Sidebar` (navigation), `MenuBar` (menu Affichage), `BookView` (message si module masqué), `Layout` (Zen dans Écrire).
  - [ ] Gestion par projet (optionnel plus tard) vs global (MVP global).
- [x] Qualité :
  - [x] Accès par URL à un module masqué : écran « Module masqué » + réactivation / réinit. affichage (pas de route cassée).

---

## 23. Module Trame (visualisation par catégories) — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] Visualiser la **trame** du roman par catégories : personnages, lieux, événements, et catégories personnalisées (Esquisser).
  - [x] Pouvoir afficher **toutes / certaines / aucune** catégorie (filtres : Toutes, Personnaliser, Scènes seules).
- [x] Périmètre :
  - [x] Affichage **matrice** : scènes (ordre de lecture) × fiches ; vue liste conservée (catégories / fiches / scènes liées).
  - [ ] Affichage **timeline** dédiée (axe temps explicite) — optionnel plus tard.
  - [x] Indiquer la présence/implication d’un item dans une scène (ex: personnage apparaît, lieu, événement associé).
  - [x] Depuis la trame : accès rapide à la scène et/ou à la fiche.
- [x] UX :
  - [x] Vue dédiée dans un roman (ex: `/book/:projectId/trame` ou onglet “Trame”).
  - [x] Filtres : catégories visibles, **fiches visibles** (cases à cocher sur la catégorie courante), **périmètre** chapitre / roman entier, statut de scène + recherche fiches.
  - [x] Mode **« Scènes seules »** : liste des scènes par chapitre (ordre de lecture), sans colonnes fiches.
- [x] Données :
  - [x] Définir un mapping scène → items (personnages/lieux/événements) :
    - [x] MVP : association manuelle (checkbox/tag) dans la scène ou dans la fiche.
    - [ ] Option : auto-détection par recherche de noms (plus tard).
  - [x] Format MVP : `linkedSceneIds` sur les fiches Esquisser (pas de migration requise).
- [ ] Qualité & performance :
  - [ ] Gros romans : virtualisation / pagination de la matrice.
  - [x] UX fluide : filtres en mémoire (pas de recalcul lourd bloquant) ; matrice défilante si nombreuses colonnes.

---

## 24. Module Menu contextuel — **livré (MVP)**

- [x] Objectifs (MVP) :
  - [x] **Menu contextuel (clic droit)** unifié via `ContextMenuProvider` / `useContextMenu`.
  - [x] Actions selon le contexte : texte éditeur, scène/chapitre (Écrire + Organiser), note, document, bibliothèque, Esquisser (liste Fiches + vues Personnages / Lieux / Événements + catégorie par URL).
- [x] UX :
  - [x] Éditeur de scène : couper / copier / coller, rechercher la sélection, ajouter au dictionnaire personnel.
  - [x] Scène / chapitre : renommer, dupliquer (scène), monter/descendre, statut, fusion/scission, lien vers Organiser (Écrire), supprimer.
  - [x] Note / document : ouvrir, renommer, dupliquer, ouvrir/copier URL (lien), supprimer.
  - [x] **Maj+F10** sur lignes liste (notes, documents, structure Écrire, chapitres Organiser, catégories/fiches Esquisser, listes Personnages/Lieux/Événements) et dans l’éditeur ; **Échap** et clic extérieur pour fermer.
  - [x] **Extension** : modale Résumé (aperçu lecture seule), jalons (Planning), liste Révisions, résultats Recherche globale, listes Analyse (mots / n-grams / nuage), tableaux de bord (accueil + roman), notes récentes (dashboard), liens fiches scène (`LinkedOutlineItemsPicker`), aperçu Import ; éditeur citations Quill (`quillContextMenu` + `textContextMenu`).
- [x] Technique :
  - [x] Composant `ContextMenu` (BEM, `ContextMenu.css`), séparateurs, items désactivés.
  - [x] Repositionnement dans le viewport (`useLayoutEffect`).
  - [x] Même sémantique que le menu Édition pour copier/couper/coller (Quill + presse-papiers).
  - [x] Helpers `quillContextMenu.js`, `textContextMenu.js` (textarea + termes d’analyse).
- [x] Accessibilité :
  - [x] `role="menu"` / `role="menuitem"`, flèches, Début/Fin, Entrée, `focus-visible`, titre `aria-labelledby` si présent.

---

## 25. Module Résumé (paragraphes / chapitres / roman) — **livré**

- [x] Objectifs (MVP) :
  - [x] Générer des **résumés** à différents niveaux : scène, chapitre, roman complet.
  - [x] Aider à la relecture, au pitch, et au suivi de cohérence.
- [x] Périmètre :
  - [x] Modes : résumé court (1–2 phrases), moyen (paragraphe), long (bullet points).
  - [x] Résumé par chapitre (agrégation des scènes), et résumé global (agrégation des chapitres).
  - [x] Stockage : sauvegarder le résumé (scène/section/projet : `summary`, `summaryGeneratedAt`, `summarySourceHash`).
- [x] UX :
  - [x] Accès « Résumé » dans l’éditeur (scène) + Organiser (chapitre) + dashboard roman + page Résumés.
  - [x] Prévisualisation + « Copier » / « Enregistrer » ; libellé « Régénérer depuis le texte actuel » + bannière si le texte source a changé (résumé potentiellement obsolète).
  - [x] Badge « À jour ? » (liste Résumés) lorsque l’empreinte ne correspond plus au manuscrit actuel.
- [x] Technique :
  - [x] MVP offline : génération locale (`summaryService` : extraction / modes, pas d’IA).
  - [ ] Option IA (plus tard) : backend ou provider ; journaliser les prompts, respecter confidentialité.
  - [x] Performance : plafond de caractères source + message si troncature ; préparation commune avec l’empreinte.
- [x] Qualité :
  - [x] Le texte original n’est pas modifié ; traçabilité (`summaryGeneratedAt`, `summarySourceHash`).

---

## 26. Module Métadonnées (panneau de synthèse) (livré MVP)

- [x] Objectifs (MVP) : panneau latéral droit, cible roman / scène / chapitre / fiche ; révisions, notes récentes, documents, résumé, infos, trame (`linkedSceneIds`).
- [x] UX : **Affichage → Panneau métadonnées**, **Paramètres → Apparence** ; masqué en Focus Zen ; sections repliables (`MetadataCollapsibleSection`) ; raccourcis + copier résumé.
- [ ] Données (suite) : liens explicites note/document ↔ scène (hors MVP).
- [x] Technique : `MetadataPanelContext`, `MetadataPanel/`, intégration BookView / Writing / Outline / ProjectDashboard.

---

## 27. Module Compte utilisateur & Connexion — **livré**

- [x] Objectifs (MVP) :
  - [x] Permettre la connexion/déconnexion à un compte utilisateur (préparation Phase 4).
  - [x] Menu utilisateur à droite : **avatar** (`UserAvatar`), email, **Mon compte** / **Déconnexion** (`MenuBarAccount`) ; paramètres app via **Édition → Paramètres** (pas depuis ce menu).
  - [x] Indicateurs **offline/online** (`useNetworkStatus` + `NetworkStatusIndicator`) et **badge synchro** (`SyncStatusBadge` + état `syncCouch`) dans la barre de menu.
- [X] Avatar personnalisé :
  - [X] Permettre à l'utilisateur de **changer son avatar** en uploadant une image (JPG/PNG/WebP).
  - [X] UI : page Compte → section "Profil" → bouton "Changer l'avatar" + aperçu immédiat.
  - [ ] Validation : taille max (2MB), formats supportés (image/\*), redimensionnement auto (crop carré 128x128px).
  - [ ] Stockage : upload via API `/api/blobs/upload` avec clé `user_avatar_{userId}`, référence dans `userSettings.avatarBlobKey`.
  - [X] Affichage : composant `UserAvatar` utilise l'avatar personnalisé si disponible, sinon génère depuis email (gravatar-style).
- [x] UI/UX :
  - [x] Zone droite : badge synchro + statut réseau + déclencheur avatar ; menu déroulant aligné à droite.
  - [x] Écrans : Connexion / Inscription sur la page **Compte** (`/account`, menu Compte) ; mot de passe oublié plus tard.
  - [x] **Visibilité mot de passe** : composant réutilisable `PasswordField` (BEM, `PasswordField/PasswordField.css`) — bouton œil pour afficher/masquer le secret ; utilisé sur la page Compte (session), formulaire **changement de mot de passe** (`ChangePasswordForm`), champs **jeton GitLab (PAT)** (`GitLabLinkSection`). Labels `aria` : « Afficher / Masquer le mot de passe », `aria-pressed`.
- [x] Technique :
  - [x] Context `Auth` + `authApi` / `authStorage` (JWT access + refresh, `fetchMe`, logout).
  - [x] Rafraîchissement : lecture du `exp` du JWT côté client pour appeler `/auth/refresh` **avant** `/auth/me` si le jeton d’accès est expiré (moins de 401 bruyants au rechargement) ; déduplication des appels `fetchMe` (Strict Mode).
  - [x] Détection réseau via `navigator.onLine` + événements `online` / `offline` (`useNetworkStatus`).
  - [x] Statut de synchro : `syncCouch` (idle/syncing/error) + **badge** dans la barre (clic → Paramètres).
- [x] Qualité :
  - [x] Cas courant token expiré : session restaurée via refresh quand le refresh token est valide.
  - [x] Erreurs réseau **fetch** : messages en français (`mapFetchError` dans `authApi`) ; erreurs auth sur la page Compte avec `role="alert"`.
  - [x] Ne pas bloquer l’usage offline (l’app reste utilisable sans compte / sans synchro).

---

## 28. Module Bulles d’aide (tooltips) — **livré**

- [x] Objectifs (MVP) :
  - [x] Bulles sur les **actions importantes** : bibliothèque, barre latérale (recherche), vue Écrire (structure, focus, scène), en-tête roman, liste documents.
  - [x] Standardiser l’affichage : composant unique `Tooltip` (BEM + `Tooltip.css`).
- [x] UX :
  - [x] Tooltip au survol + au focus clavier ; `aria-describedby` fusionné sur l’élément déclencheur.
  - [x] Lien optionnel vers `/help` depuis la bulle (`showHelpLink`).
  - [x] Désactivation dans **Paramètres → Aide à l’écran** (`ui.tooltipsEnabled` dans `userSettings`).
- [x] Technique :
  - [x] Composant réutilisable `client/src/components/Tooltip/Tooltip.jsx`.
  - [x] Positions `top` | `bottom` | `left` | `right` | `auto` + bulle en `position: fixed` (portail) + recalcul au scroll/redimensionnement.
- [x] Accessibilité :
  - [x] ARIA `aria-describedby` + rôle `tooltip`.
  - [x] Fermeture **Échap** ; délais survol (ouverture ~400 ms, fermeture ~250 ms) ; ouverture immédiate au focus ; survol de la bulle conservé (lien Aide).

---

## 29. Module Analyse — Fréquence des mots & des phrases — **livré**

- [x] Objectifs (MVP) :
  - [x] Analyser un roman, une section (chapitre) ou une scène : **fréquence des mots** et **expressions (n-grams)**.
  - [x] Aider à repérer répétitions et mots fréquents (mots vides FR exclus en option).
- [x] Périmètre :
  - [x] Scope : **roman entier** / **chapitre (section)** / **scène** (liste ordonnée de lecture).
  - [x] Options : exclure **stop-words FR**, regroupement **sans accents** (casse neutralisée) ; lemmatisation hors MVP.
  - [x] Affichage : top N mots, **nuage de mots** (aperçu optionnel), **n-grams** (2–5 mots, bornes réglables).
- [x] UX :
  - [x] Vue **Analyse** (`/book/:id/analyze`) depuis **Outils** et barre latérale du roman.
  - [x] Clic sur un mot ou une expression → ouvre **Recherche** (Ctrl+K) avec le terme prérempli (`SearchModalContext`).
- [x] Technique :
  - [x] Pipeline : `htmlToPlainText` (HTML Quill → texte), tokenisation, normalisation, comptages (`services/analysis/`).
  - [x] **Web Worker** au-delà d’un seuil de caractères (~48k) pour ne pas bloquer l’UI.
  - [x] Recalcul automatique quand le texte ou les options changent (`useAsyncAnalysis` + empreinte `_rev` des scènes).

---

## 30. Module Raccourcis clavier (configurables) (livré MVP)

- [x] Objectifs (MVP) :
  - [x] Liste d’actions configurables : navigation (recherche), affichage (focus écriture), fichier (sous, export, import, impression, ouvrir dossier roman), aide (F1).
  - [x] **Personnalisation** par action : capture clavier, reset par ligne ou tout réinitialiser.
- [x] UX :
  - [x] Paramètres → onglet « Raccourcis » (`?tab=shortcuts`) : filtre, modification, reset ligne / global.
  - [x] Détection des **conflits** (deux actions → même combinaison) ; message d’erreur tant que non résolu.
  - [x] **MenuBar** : libellés dynamiques via `getShortcutDisplay` + `shortcutActionId` sur les entrées concernées.
- [x] Technique :
  - [x] Définitions : `client/src/services/keyboard/shortcutDefaults.js` ; fusion / conflits : `shortcutMerge.js` ; match / champs texte : `shortcutMatch.js` ; affichage / capture : `shortcutFormat.js`.
  - [x] Gestionnaire global : `keydown` dans `Layout.jsx` (respect `allowInInput` + `isTextInputTarget`).
  - [x] Persistance : `doc.keyboard.bindings` dans les réglages utilisateur (`UiSettings.jsx`, merge avec défauts).
  - [x] UI dédiée : `ShortcutsSettings/` (BEM, CSS colocalisé).
- [ ] Hors périmètre actuel (produit) : raccourcis **Édition** (Ctrl+Z, etc.) dans le même écran — toujours gérés par le menu / navigateur dans l’éditeur (`MenuBar` `dispatchEditShortcut`).

---

## 31. Module Révisions (versioning des romans) (livré MVP)

- [x] Objectifs (MVP) :
  - [x] **Révisions** = snapshots de toutes les scènes du roman + métadonnées (date, nom, notes).
  - [x] **Comparer** le snapshot à l’état actuel (mots par scène, Δ mots, estimation jetons ajoutés/retirés).
  - [x] **Restaurer** une scène, un chapitre (toutes les scènes du chapitre présentes dans le snapshot) ou l’ensemble des scènes capturées (avec confirmation).
- [x] UX :
  - [x] Vue **Révisions** (`/book/:id/revisions`) : liste, création snapshot, édition nom/notes, suppression.
  - [x] Modale d’avertissement avant toute restauration (écrasement du contenu actuel).
  - [x] Accès **Outils** (menu) et barre latérale du roman.
- [x] Technique :
  - [x] Document PouchDB `type: revision`, préfixe `_id` `revision_`, champ `sceneSnapshots[]` (HTML scène + titre, statut, ordre, comptage mots).
  - [x] Rétention : **50** révisions les plus récentes par projet (`revisionService.MAX_REVISIONS_PER_PROJECT`).
  - [x] Modules : `services/revisions/revisionService.js`, `revisionWordDiff.js`, `revisionComparison.js` ; UI `RevisionsView/`, `RevisionCreateBar/`, `RevisionRestoreDialog/`, `RevisionCompareTable/` (BEM).
  - [ ] À venir : export archive des révisions, diff texte riche, compression dédiée.
- [x] Compatibilité **offline-first** (données locales comme le reste du manuscrit).

---

## 32. Phase Backend (livré MVP+)

- [x] Objectifs :
  - [x] Backend Node opérationnel : authentification, blobs, API `/api/data`, provisioning CouchDB — base pour synchro multi‑appareils et évolutions (partage, collaboration).
  - [x] Aligner la stack : **PouchDB côté client ↔ CouchDB côté serveur** — réplication bidirectionnelle configurable (Paramètres → Synchronisation CouchDB) ; backend Node pour les APIs métier/actifs et le socle auth.
  - [x] Préparer une architecture compatible offline-first (le client reste utilisable sans réseau ; la synchro est optionnelle).
- [x] Auth & comptes :
  - [x] Inscription / connexion (email + mot de passe) + reset password (non inclus MVP).
  - [x] Sessions (JWT + refresh) et gestion des rôles (utilisateur / admin — MVP role=user).
- [x] API & modèles :
  - [x] API REST générique (CRUD) pour projets/sections/scènes/notes/documents (MVP stockage SQLite), préfixe **`/api/data`** (évite les collisions avec `/api/couchdb`, `/api/auth`, etc.).
  - [x] Pagination (limit/offset) + tri par updatedAt desc (MVP).
  - [x] Versioning et migrations de schémas.
- [x] Stockage & fichiers :
  - [x] Stockage des assets (couvertures, images documents) : **SQLite côté serveur** pour le MVP (Phase 32).
  - [x] Exposer une API `blobStorage` (upload / download / delete) consommée par le client.
  - [x] Client : déduplication / cache des clés blob absentes ; vignettes documents **image** avec état explicite « Introuvable » / « Erreur » si le fichier n’est pas sur le serveur (404).
  - [ ] Politique de rétention et quotas (optionnel).
- [x] Synchro & conflits :
  - [x] **MVP** : réplication PouchDB ↔ CouchDB (`live` + `retry`) ; persistance des paramètres dans `userSettings_global` ; **Docker Compose + CORS** (`docker-compose.yml`, `couchdb/local.d/`) ; **provisioning** `GET /api/couchdb/connection` (JWT → utilisateur + base CouchDB + secrets en SQLite backend).
  - [x] Provisioning : création automatique de la base système **`_users`** sur CouchDB si elle est absente (évite l’erreur « Database does not exist » à la création d’un compte applicatif).
  - [x] Stratégie de résolution des conflits (dernier écrit / merge / choix utilisateur) au-delà du comportement par défaut CouchDB.
  - [x] Journalisation (audit) et historique (optionnel).
- [x] Sécurité :
  - [x] ACL par projet (propriétaire, collaborateurs, lecture seule).
  - [x] Rate limiting, logs, protection XSS/CSRF (si cookies), sanitation.
- [x] Déploiement & ops :
  - [x] Environnements (dev/staging/prod), variables d’env, sauvegardes DB.
  - [x] CI/CD + monitoring (erreurs, perf).

---

## 33. Phases 4 & 5 — Synchro & PWA (plan principal)

**Phase 4 — synchro données** : CouchDB comme base distante, réplication PouchDB ↔ CouchDB. **État** : côté client, synchro activable dans les paramètres (URL CouchDB, identifiants, base par compte) ; **badge de synchro** dans la barre de menu (§ 27). **Déploiement** : guide **CORS / `local.ini` / API `_config` / Nginx** pour administrateurs CouchDB — `deploy/couchdb-cors.md` + `deploy/couchdb-cors-example.ini`.

Le backend Node (§ 32) reste complémentaire (API métier, blobs, auth app) ; la synchro multi‑appareils des documents PouchDB repose sur **CouchDB**.

- **Phase 4** : [x] sync PouchDB ↔ CouchDB (MVP) ; [x] doc déploiement **CORS** (origines dev Vite/Electron + prod, en-têtes `Authorization`) ; [ ] durcissement prod restant (secrets, politique de conflits avancée, monitoring) ; [ ] doc utilisateur **JWT app ≠ utilisateur CouchDB** (pédagogie / FAQ).
- **Phase 5** : [x] PWA navigateur (`vite-plugin-pwa` : manifest, SW Workbox ; désactivé en **dev** pour éviter interception Vite) ; [ ] stratégie cache / mises à jour PWA affinée ; [ ] pas de SW en **build Electron** (chargement `file://` depuis `dist/` ; shim `virtual:pwa-register/react` pour le build).

---

## 34. Module Filtres et Tri avancés

### Objectifs

- Permettre aux utilisateurs de **filtrer et trier** efficacement les contenus dans tous les modules
- Améliorer la **navigation** dans les projets volumineux avec de nombreux éléments
- Proposer des **filtres intelligents** et des options de tri personnalisables

### Périmètre (MVP)

#### Module Esquisser

- **Filtres catégories** :
  - [ ] Filtre alphabétique (A-Z, Z-A)
  - [ ] Filtre par nombre de fiches (croissant/décroissant)
  - [ ] Filtre par type (personnages/lieux/événements/custom)
  - [ ] Filtre par date de création/modification
  - [ ] Barre de recherche pour filtrer les catégories par nom

- **Filtres fiches** (dans chaque catégorie) :
  - [ ] Recherche plein texte dans les fiches
  - [ ] Filtre par statut (lié/non lié aux scènes)
  - [ ] Filtre par présence de contenu (vides/remplies)
  - [ ] Filtre par date de création/modification
  - [ ] Tri alphabétique des fiches

#### Module Écrire

- **Filtres structure** :
  - [ ] Filtre par type de section (actes/chapitres/scènes)
  - [ ] Filtre par statut de scène (todo/premier jet/révisé/terminé)
  - [ ] Filtre par nombre de mots (court/moyen/long)
  - [ ] Filtre par date de modification
  - [ ] Recherche dans les titres de sections/scènes

- **Filtres scènes** :
  - [ ] Filtre par personnages liés
  - [ ] Filtre par lieux liés
  - [ ] Filtre par événements liés
  - [ ] Filtre par présence de notes liées

#### Module Organiser

- **Filtres avancés** :
  - [ ] Filtre par niveau hiérarchique
  - [ ] Filtre par nombre d'éléments
  - [ ] Filtre par progression (complété/en cours)
  - [ ] Recherche dans tous les niveaux

#### Module Notes

- **Filtres notes** :
  - [ ] Filtre par tags
  - [ ] Filtre par date
  - [ ] Filtre par présence de liens
  - [ ] Recherche plein texte
  - [ ] Tri par pertinence/date/titre

#### Module Documents

- **Filtres documents** :
  - [ ] Filtre par type (image/lien/fichier)
  - [ ] Filtre par format
  - [ ] Filtre par taille
  - [ ] Filtre par date d'ajout
  - [ ] Recherche dans les métadonnées

### UX & Interface

#### Composants de filtre

- **Barre de filtre** : Zone dédiée en haut des listes
- **Tags actifs** : Affichage des filtres appliqués avec possibilité de suppression
- **Recherche unifiée** : Champ de recherche avec auto-complétion
- **Options de tri** : Menu déroulant pour choisir le critère de tri

#### Comportements

- **Filtres combinés** : Possibilité d'appliquer plusieurs filtres simultanément
- **Persistance** : Mémorisation des filtres préférés par utilisateur
- **Reset rapide** : Bouton pour réinitialiser tous les filtres
- **Compteurs** : Affichage du nombre d'éléments filtrés

#### Accessibilité

- **Clavier** : Navigation complète au clavier dans les filtres
- **Lecteur d'écran** : Labels et états clairement annoncés
- **Contrastes** : Visibilité des filtres actifs et options

### Technique

#### Architecture

- **Hook unifiedFilters** : Hook centralisé pour la gestion des filtres
- **FilterContext** : Context React pour partager l'état des filtres
- **FilterComponents** : Composants réutilisables (SearchBar, FilterTag, SortSelect)
- **FilterUtils** : Fonctions utilitaires de filtrage et tri

#### Performance

- **Debounce** : Application des filtres avec délai pour éviter les re-rendus
- **Memoization** : Mémorisation des résultats de filtrage
- **Virtualisation** : Pour les listes très longues (>1000 éléments)
- **Indexation** : Index locaux pour accélérer les recherches

#### Stockage

- **Persistance locale** : `userSettings_global.filters.{module}`
- **Filtres sauvegardés** : Préréglages nommés par l'utilisateur
- **Partage** : Export/import des configurations de filtres

### Qualité & Tests

#### Tests unitaires

- **Fonctions de filtrage** : Validation des algorithmes
- **Composants UI** : Rendu correct des états
- **Performance** : Temps de filtrage sur gros jeux de données

#### Tests d'intégration

- **Scénarios réels** : Filtres sur projets volumineux
- **Comportements edge cases** : Filtres vides, conflits, limites
- **Accessibilité** : Tests automatisés WCAG

### Priorisation

#### Phase Filtres 1 (MVP)

- [ ] **Esquisser** : Filtres catégories et fiches de base
- [ ] **Écrire** : Filtres structure et statuts
- [ ] **Notes** : Filtres par tags et recherche
- [ ] **Composants** : Barre de filtre unifiée

#### Phase Filtres 2 (Avancé)

- [ ] **Filtres croisés** : Liens entre modules (personnages/scènes)
- [ ] **Filtres personnalisés** : Création de filtres sauvegardés
- [ ] **Recherche avancée** : Opérateurs booléens, expressions régulières
- [ ] **Analytics** : Statistiques d'utilisation des filtres

#### Phase Filtres 3 (Expert)

- [ ] **IA assistée** : Suggestions de filtres basées sur l'usage
- [ ] **Filtres temporels** : Évolution dans le temps
- [ ] **Collaboration** : Partage de configurations de filtres
- [ ] **API externe** : Intégration avec services de recherche

---

## 35. Avancement et prochaines étapes

_Synthèse alignée sur le code (`client/src`, `backend/`) et les sections détaillées §1–§38._

### Socle & navigation

- **Phase 1 — React + PouchDB** : **livré** (routing, schéma, Bibliothèque, Esquisser, hooks, lien fiches ↔ scènes). _Dette légère_ : §1.7 (ligne « Étendre la sauvegarde auto ») — quelques champs peuvent encore gagner en homogénéité.
- **Phase 2 — Éditeur & Dashboards** : **livré** (Écrire, dashboards global + roman).
- **Phase 3 — Organisation** : **livré** (Organiser, DnD, fusion/scission).
- **§6 Conventions** : **livré** (BEM, CSS colocalisé, `lint:conventions`).

### Modules fonctionnels (noyau roman)

| Zone                                                                | État                                                                                        |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Esquisser, Écrire, Organiser, Notes, Documents                      | **MVP livré**                                                                               |
| Export, Import (.md/.txt), Impression, Enregistrement (ZIP/dossier) | **MVP livré**                                                                               |
| Compilation (DOCX/PDF/print), Thème, Recherche, Correcteur          | **MVP livré**                                                                               |
| Programmer (Schedule)                                               | **MVP livré** (`/book/:id/schedule`)                                                        |
| Trame, Métadonnées, Résumés, Analyse                                | **MVP livré**                                                                               |
| Menu contextuel, Raccourcis, Révisions, Citations (Quill)           | **MVP livré**                                                                               |
| Paramètres (`/settings`), Affichage & Focus (Zen, modules masqués)  | **MVP livré**                                                                               |
| Aide, Onboarding, Tooltips, Compte / Auth UI (+ visibilité MDP)     | **MVP livré**                                                                               |
| Git GitHub/GitLab                                                   | **MVP livré** (API HTTP ; pas simple-git dans le navigateur - voir §19)                     |
| Backend §32                                                         | **MVP+ livré** (auth, blobs, `/api/data`, CouchDB provisioning, ACL, audit, rate limit, CI) |
| Filtres et Tri avancés                                              | **Spécifié** (§34 - roadmap détaillée, MVP prioritaire)                                      |

### Ce qui reste prioritaire (produit / infra)

1. **Phase 4 — Synchro** : durcissement **production** (HTTPS, CORS, secrets, doc déploiement CouchDB) ; clarifier **JWT app ≠ utilisateur CouchDB** dans la doc utilisateur.
2. **Phase 5 — PWA** : Service Worker, installation, stratégie de cache.
3. **Accès web (navigateur)** : l’application doit être **accessible depuis le web** (déploiement front + backend) et utilisable dans un navigateur moderne (mode offline-first conservé via PWA).
4. **Module Administration** : créer un module d’administration permettant de **tout paramétrer et modifier** (configuration, comptes/ACL, synchro, diagnostics), ainsi que d’assurer la **maintenance** et les **mises à jour**.
5. **Provisioning GitLab (comptes + projets)** :
   - **À l’inscription** : en plus de CouchDB, créer un **compte GitLab** pour l’utilisateur, avec des identifiants alignés sur ceux de l’application (même e-mail/login ; mot de passe géré selon politique de sécurité).
   - **À la création d’un roman** : créer automatiquement un **projet GitLab** portant le **même nom** que le roman choisi par l’utilisateur (gestion des collisions : suffixe, slug, ou namespace dédié).
   - **Sécurité & conformité** : ne jamais stocker de mot de passe GitLab en clair côté client ; privilégier jetons/flows admin ; journaliser les opérations et prévoir rollback/retry.
5. **Qualité §8** : tests étendus (Pouch mocks, hooks), e2e optionnel, accessibilité (WCAG audit, Quill), virtualisation listes si très gros manuscrits, historique scène **UI** (stub `sceneHistory.js`).

### Extensions & dettes documentées (non bloquantes MVP)

- Import **.docx** (§12), images dans le corps des scènes (compilation), quotas blobs (§32), fuzzy search (§16), timeline Trame, auto-liens métadonnées note/doc scène (§26), modes Affichage avancés (split, stats, lecture, pagination §22), export archive révisions (§31), tests manuels impression/enregistrement/compil sur gros jeux de données.
- Settings : **tests auto** persistance/migration (§21).
- **Filtres et Tri avancés** (§34) : Amélioration navigation dans projets volumineux, filtres intelligents multi-modules.

### Où en est le dépôt (résumé technique)

- **Client** : `App.jsx` — routes globales ; vues roman via `BookView` (`outline`, `writing`, `organize`, `schedule`, `notes`, `documents`, `summaries`, `analyze`, `revisions`, `trame`, `export`, `import`, `print`, `save`, `compile`, …).
- **Données** : PouchDB offline-first ; synchro CouchDB optionnelle ; compte JWT + refresh pour backend / blobs.
- **Prochaine étape typique** : selon priorité — **PWA** ou **durcissement synchro prod**, puis renforcement **tests & a11y** (§8).

---

## 35. Application Electron — Version autonome desktop

### Objectifs

- Rendre Easy-Novels disponible comme **application desktop autonome** avec Electron
- Conserver l'architecture offline-first et toutes les fonctionnalités web
- Fournir une expérience native (intégration OS, raccourcis, notifications)

### Périmètre (MVP)

#### Architecture Electron

- [ ] Structure : `main/` (processus principal) + `preload/` (sécurité) + `client/` (renderer React)
- [ ] Packaging : builds pour Windows (NSIS), macOS (DMG), Linux (AppImage/DEB) via Electron Builder
- [ ] Auto-update : intégration `electron-updater` pour mises à jour automatiques

#### Fonctionnalités natives

- [ ] **Menu application** : Fichier (Nouveau roman, Ouvrir, Importer), Édition, Affichage, Aide
- [ ] **Raccourcis système** : Ctrl+N (nouveau roman), Ctrl+O (ouvrir), Ctrl+S (sauvegarder), Ctrl+Q (quitter)
- [ ] **Intégration OS** : association fichiers `.easy-novels` (export), zone de notification
- [ ] **Stockage local** : accès natif au système de fichiers pour les exports/imports (File System Access natif)
- [ ] **Barre de titre personnalisée** : boutons Windows/macOS natifs + titre du roman courant

#### Avantages vs version web

- [ ] **Performance** : démarrage plus rapide, pas de surcharge navigateur
- [ ] **Intégration** : menus natifs, dock/taskbar, notifications système
- [ ] **Fiabilité** : pas de dépendance à un navigateur, comportement cohérent
- [ ] **Distribution** : installation simplifiée pour utilisateurs non-techniques

### Technique

#### Processus principal (main)

- [ ] Gestion fenêtres : principale, prévisualisation export, modales système
- [ ] Menu natif : dynamique selon contexte (roman ouvert, vue courante)
- [ ] IPC communication : sécurisée entre main et renderer (preload scripts)
- [ ] Auto-update : vérification au démarrage + notification silencieuse

#### Renderer (client React)

- [ ] Détection environnement : `window.electronAPI` via preload
- [ ] Adaptations UI : menus natifs, raccourcis, intégrations OS
- [ ] Stockage : préférence File System Access natif si disponible

#### Sécurité

- [ ] `contextIsolation: true` + `nodeIntegration: false`
- [ ] Preload scripts minimalistes : APIs exposées contrôlées
- [ ] Validation IPC : toutes les communications main↔renderer validées

### Déploiement & Distribution

#### Builds automatisés

- [ ] CI/CD : GitHub Actions pour builds multi-plateformes
- [ ] Signature code : Windows (Authenticode), macOS (notarization)
- [ ] Notarization : Apple Developer ID pour distribution macOS

#### Canaux de distribution

- [ ] **Stable** : releases GitHub avec binaires signés
- [ ] **Beta** : builds automatiques pour testeurs avancés
- [ ] Mise à jour : `electron-updater` avec progression silencieuse

### Migration & Compatibilité

#### Données utilisateur

- [ ] Migration automatique : détecter installation web existante et proposer migration
- [ ] Portabilité : même format de données PouchDB entre versions web/Electron
- [ ] Synchronisation : compatibilité totale avec backend existant (CouchDB, blobs)

#### Parité fonctionnelle

- [ ] 100% des fonctionnalités web disponibles dans Electron
- [ ] Tests E2E : couverture des deux plateformes (web + Electron)
- [ ] Documentation : guide d'installation et différences web/Electron

### Priorisation

#### Phase Electron 1 (MVP)

- [ ] Structure de base Electron + packaging
- [ ] Menu natif + raccourcis essentiels
- [ ] Intégration File System Access natif

#### Phase Electron 2 (Polish)

- [ ] Auto-update complet
- [ ] Notifications système
- [ ] Optimisations performance

#### Phase Electron 3 (Avancé)

- [ ] Plugins/thèmes natifs
- [ ] Intégrations cloud natives (Dropbox, Google Drive)
- [ ] Mode multi-fenêtres

---

## 36. Wiki intégré

### Objectifs

- Créer un **wiki intégré** pour centraliser la documentation, guides et bonnes pratiques
- Permettre aux utilisateurs de **contribuer** et **partager** leurs connaissances
- Compléter l'aide existante avec du contenu communautaire et des tutoriels avancés

### Périmètre (MVP)

---

## 37. Notice complète de l'application — Documentation utilisateur

### Objectifs

- Créer une **notice complète** et professionnelle d'Easy-Novels
- Fournir une documentation **exhaustive** pour tous les niveaux d'utilisateurs
- Disposer d'un document **réutilisable** pour support, formation et marketing

### Périmètre (MVP)

#### Structure de la notice

- [ ] **Guide d'installation** : système requis, installation web/Electron, configuration initiale
- [ ] **Premiers pas** : création de compte, premier roman, interface générale
- [ ] **Modules détaillés** : description complète de chaque fonctionnalité avec captures d'écran
- [ ] **Bonnes pratiques** : méthodologie d'écriture, organisation, productivité
- [ ] **Dépannage** : problèmes courants, solutions, contacter le support
- [ ] **Références** : glossaire, raccourcis, formats de fichiers

#### Contenu par module

##### Module Bibliothèque

- [ ] **Création et gestion** : nouveau roman, métadonnées, statuts, suppression
- [ ] **Import/Export** : formats supportés, migration, compatibilité
- [ ] **Vue d'ensemble** : tri, filtrage, recherche, aperçu rapide
- [ ] **Opérations groupées** : sélections multiples, actions en lot

##### Module Esquisser

- [ ] **Structure des fiches** : catégories, champs personnalisés, liens
- [ ] **Personnages** : fiches détaillées, relations, archétypes
- [ ] **Lieux et univers** : cartographie, descriptions, cohérence
- [ ] **Événements et intrigues** : timeline, arcs narratifs, liens scènes

##### Module Écrire

- [ ] **Éditeur Quill** : interface, formatage, raccourcis, mode focus
- [ ] **Organisation** : chapitres, scènes, statuts, progression
- [ ] **Outils d'écriture** : compteur mots, objectifs, timer
- [ ] **Sauvegarde** : automatique, versions, récupération

##### Module Organiser

- [ ] **Structure hiérarchique** : actes, chapitres, scènes, réorganisation
- [ ] **Drag & Drop** : manipulation visuelle, raccourcis clavier
- [ ] **Opérations avancées** : fusion, scission, duplication
- [ ] **Vue d'ensemble** : timeline, résumés, statistiques

##### Module Notes et Documents

- [ ] **Prise de notes** : formatage, tags, recherche, liens
- [ ] **Gestion documents** : import, classement, aperçu, stockage
- [ ] **Intégration** : liens avec scènes, références croisées
- [ ] **Workflow** : capture d'idées, organisation, récupération

#### Fonctionnalités transverses

##### Synchronisation et sauvegarde

- [ ] **Compte utilisateur** : inscription, connexion, profils, sécurité
- [ ] **Synchronisation CouchDB** : configuration, conflits, état
- [ ] **Backup local** : export, restauration, format, sécurité
- [ ] **Multi-appareils** : téléphone, tablette, ordinateur

##### Thème et interface

- [ ] **Personnalisation** : thèmes, polices, couleurs, agencement
- [ ] **Accessibilité** : lecteur d'écran, clavier, contrastes
- [ ] **Raccourcis** : liste complète, personnalisation
- [ ] **Langues** : support multilingue, traduction

##### Import/Export avancés

- [ ] **Formats supportés** : .docx, .txt, .md, .pdf, .html
- [ ] **Options d'export** : contenu, mise en page, métadonnées
- [ ] **Compilation** : livre final, couverture, table matières
- [ ] **Publication** : préparation, validation, distribution

### Production et diffusion

#### Format et support

- [ ] **PDF interactif** : navigation, recherche, liens cliquables
- [ ] **Version web** : HTML responsive, mise à jour automatique
- [ ] **Version imprimable** : mise en page professionnelle, A4/Letter
- [ ] **Vidéos tutorielles** : démonstrations, bonnes pratiques

#### Localisation

- [ ] **Français** : version principale, terminology littéraire
- [ ] **Anglais** : traduction professionnelle, adaptation culturelle
- [ ] **Autres langues** : espagnol, allemand, italien (communauté)
- [ ] **Mise à jour** : processus de traduction, validation

#### Accessibilité

- [ ] **Formats alternatifs** : audio (synthèse vocale), grand caractères
- [ ] **Lecture simplifiée** : résumés, guides visuels
- [ ] **Support multimédia** : vidéos sous-titrées, captures d'écran commentées
- [ ] **Validation WCAG** : tests automatisés, audit manuel

### Technique

#### Outils de création

- [ ] **Rédaction collaborative** : Google Docs, Notion, révision par pairs
- [ ] **Captures d'écran** : outil intégré, annotations, mises à jour
- [ ] **Gestion des versions** : suivi des modifications, approbation
- [ ] **Automatisation** : génération depuis code, screenshots, export

#### Infrastructure documentation

- [ ] **Dépôt centralisé** : versionnement, branche stable/bêta
- [ ] **Intégration continue** : validation automatique, tests
- [ ] **Analytics** : consultation des pages, feedback utilisateurs
- [ ] **Feedback intégré** : suggestions, erreurs, améliorations

### Qualité et maintenance

#### Processus éditorial

- [ ] **Relecture professionnelle** : correcteur, validation technique
- [ ] **Tests utilisateurs** : novices, experts, cas d'usage réels
- [ ] **Validation pratique** : tutoriels suivis, résultats obtenus
- [ ] **Mises à jour** : nouvelles fonctionnalités, corrections, évolution

#### Support et assistance

- [ ] **Centre d'aide** : FAQ, recherche, contact support
- [ ] **Formation** : webinaires, ateliers, certification
- [ ] **Communauté** : forums, groupes, partage d'expériences
- [ ] **Évolution** : roadmap transparente, contribution utilisateur

### Extensions avancées

#### Notice interactive

- [ ] **Version web dynamique** : recherche, navigation contextuelle
- [ ] **Guides pas-à-pas** : assistés, interactifs, progression
- [ ] **Simulations** : environnement test, données exemples, sandbox
- [ ] **Personnalisation** : contenu adapté au profil utilisateur

#### Intelligence artificielle

- [ ] **Assistant documentation** : questions naturelles, réponses contextuelles
- [ ] **Recherche sémantique** : compréhension intention, suggestions
- [ ] **Génération automatique** : mises à jour depuis code, captures
- [ ] **Analyse d'usage** : optimisation contenu, parcours utilisateurs
- [ ] **Module IA (écriture)** : utiliser ses comptes IA (ChatGPT, DeepSeek, Mistral, etc.) pour assister la création et l’écriture des romans :
  - [ ] Connexion providers : gestion des clés/tokens, sélection du modèle, paramètres (température, longueur), quotas & coûts.
  - [ ] Modes : chat libre, prompts guidés (plan, synopsis, fiches personnages/lieux, scènes), réécriture (style, ton, longueur), correction / suggestions.
  - [ ] Contexte contrôlé : choisir ce qui est envoyé (scène courante, chapitre, résumé, notes, fiches) + masquage/anonymisation optionnels.
  - [ ] UX : panneau latéral “Assistant IA”, actions “insérer / remplacer / proposer”, historique des échanges par projet.
  - [ ] Sécurité & confidentialité : opt-in explicite, avertissements, journalisation locale, mode “ne rien envoyer par défaut”, purge facile.
  - [ ] Offline-first : fonctionnement dégradé (prompts stockés, relecture hors-ligne), sans bloquer le cœur de l’app.
  - [ ] Tests : garde-fous (tokens, erreurs réseau), non-régression sur écriture/export, accessibilité (clavier/lecteur d’écran).

### Priorisation

#### Phase Notice 1 (MVP)

- [ ] Contenu essentiel des modules principaux
- [ ] Guide d'installation et premiers pas
- [ ] PDF de base avec captures d'écran
- [ ] FAQ et dépannage courant

#### Phase Notice 2 (Complète)

- [ ] Documentation exhaustive de toutes fonctionnalités
- [ ] Vidéos tutorielles et guides interactifs
- [ ] Support multilingue et accessibilité
- [ ] Centre d'aide et communauté

#### Phase Notice 3 (Avancée)

- [ ] Notice interactive avec IA
- [ ] Personnalisation contextuelle
- [ ] Formation certifiante
- [ ] Évolution continue basée usage

---

_Document créé pour `easy-novels-V2`. À mettre à jour au fil des livrables._
