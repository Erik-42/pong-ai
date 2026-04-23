Voici une structure de **Wiki** complète pour **Easy-Novels**. Ce document est conçu pour être intégré directement dans votre projet (via un dossier `/docs` sur GitHub ou une section "Aide" dans l'app) afin de guider les utilisateurs et les futurs contributeurs.

---

# 📖 Wiki Easy-Novels

Bienvenue dans le guide officiel d'**Easy-Novels**, l'espace de travail ultime pour mener votre manuscrit du premier mot jusqu'au point final.

## 🚀 Bien démarrer

* **[Installation](https://www.google.com/search?q=%23)** : Comment installer l'application (Web, PWA, Mobile).
* **[Premier Projet](https://www.google.com/search?q=%23)** : Créer votre premier roman et configurer vos préférences.
* **[Interface](https://www.google.com/search?q=%23)** : Comprendre les différents modes (Sépia, Dark, Focus).

---

## 🛠 Les Modules de l'Application

### 1. Bibliothèque (Library)

La Bibliothèque est votre centre de commande. Vous pouvez y gérer plusieurs romans simultanément.

* **Projets récents** : Accès rapide à vos travaux en cours.
* **Archivage** : Mettez de côté les projets terminés pour garder votre espace propre.

### 2. Esquisser (Outline)

Le cerveau de votre roman.

* **Catégories** : Créez des dossiers pour vos Personnages, Lieux, et Intrigues.
* **Fiches** : Chaque fiche permet de stocker des descriptions détaillées et d'y lier des images de référence.
* **Interconnexion** : Mentionnez vos fiches directement dans vos scènes d'écriture.

### 3. Écrire (Writing)

L'éditeur de texte optimisé pour le "Deep Work".

* **Rich Text** : Support du gras, italique et titres via l'éditeur Quill.js.
* **Mode Focus** : Masque toute l'interface pour ne laisser que vous et vos mots.
* **Statuts de scène** : Gérez l'avancement (Brouillon, Révisé, Terminé).

### 4. Programmer (Schedule)

Le module de productivité pour ne jamais rater une deadline.

* **Objectif de mots** : Fixez un but global (ex: 50 000 mots).
* **Calculateur quotidien** : L'app calcule automatiquement combien de mots vous devez écrire par jour selon votre date d'échéance.
* **Stats** : Visualisez vos jours les plus productifs sous forme de graphiques.

### 5. Documents & Notes

* **Sources** : Importez des PDF ou des images pour vos recherches.
* **Notes Rapides** : Un bloc-notes flottant pour capturer les idées soudaines sans quitter votre chapitre.

---

## 💾 Sauvegarde & Synchronisation

### Technologie "Offline-First"

Easy-Novels utilise **PouchDB**. Cela signifie :

1. **Zéro latence** : Vos changements sont enregistrés instantanément sur votre appareil.
2. **Mode Hors-ligne** : Vous pouvez écrire dans le train ou en avion sans connexion.
3. **Synchro Cloud** : Dès que vous retrouvez internet, vos données sont poussées vers le serveur sécurisé **CouchDB**.

---

## 📤 Import & Export

* **Importer** : Accepte les fichiers `.docx`, `.md`, et `.txt`. L'app peut tenter de diviser automatiquement le texte en chapitres.
* **Exporter** : Générez votre manuscrit prêt pour l'édition :
* **Markdown** (pour les puristes).
* **Word (.docx)** (pour les éditeurs).
* **PDF** (pour les bêta-lecteurs).



---

## 👩‍💻 Guide du Développeur (Stack Technique)

Pour ceux qui souhaitent contribuer au projet sur GitHub :

* **Frontend** : React + Vite.
* **Routage** : React Router pour une navigation fluide (SPA).
* **Base de données** : PouchDB (Local) & CouchDB (Sync).
* **UI** : CSS Modules (BEM) + `@dnd-kit` pour le glisser-déposer.

---

## ❓ FAQ (Foire Aux Questions)

**Où sont stockées mes données ?**
Par défaut, elles sont dans votre navigateur (IndexedDB). Si vous créez un compte, elles sont chiffrées et synchronisées sur nos serveurs.

**L'application est-elle gratuite ?**
La version de base et l'utilisation locale sont totalement gratuites. Une version Premium pourra être proposée pour le stockage cloud illimité de documents lourds.

---

### Prochaine étape pour votre Wiki :

Souhaitez-vous que je rédige un **"Guide de Style d'Écriture"** à intégrer dans le Wiki pour conseiller les utilisateurs sur la meilleure façon de structurer un roman (Actes, Incidents déclencheurs, etc.) ?
