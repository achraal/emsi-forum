# 📘 Guide Pratique Jira & Confluence — Projet EMSI Forum

Ce document est un **guide clé-en-main prêt à copier-coller** pour mettre en place la gestion de projet **Jira** et la documentation technique **Confluence** du monorepo `emsi-forum` (Backend API, Application Mobile Expo, Service RAG Multimodal & DevOps).

> **Répartition de l'équipe (alignée sur `TODO.md`)** :
> - **Membre 1** : Fonctionnalités initiales + **RAG Multimodal** (`emsi-forum-rag/`, `RagChatScreen.tsx`) | **DevOps** : Pipelines CI/CD, **Jira & Confluence**
> - **Membre 2** : Mise à jour des données + **Carte 2D/3D** (`Map2DScreen.tsx`, `Map3DScreen.tsx`) | **DevOps** : `Dockerfile` & `docker-compose`
> - **Membre 3** : **Offres Stages/PFE & Candidatures Express** (`api/offers.py` + écrans offres) | **DevOps** : SonarQube, Trivy, Tests auto, Prometheus/Grafana, PR Git

---

## 🧭 Sommaire

1. [Partie 1 — Mise en place de Jira](#-partie-1--mise-en-place-de-jira)
   - [1.1 Configuration du projet & Workflow](#11-configuration-du-projet--workflow)
   - [1.2 Epics à créer](#12-epics-à-créer)
   - [1.3 Tickets Jira prêts à copier-coller](#13-tickets-jira-prêts-à-copier-coller)
   - [1.4 Conventions Git ↔ Jira (Smart Commits)](#14-conventions-git--jira-smart-commits)
2. [Partie 2 — Mise en place de Confluence](#-partie-2--mise-en-place-de-confluence)
   - [2.1 Arborescence de l'espace Confluence](#21-arborescence-de-lespace-confluence)
   - [2.2 Page 1 : Accueil & Vue d'ensemble](#22-page-1--accueil--vue-densemble-architecture-globale)
   - [2.3 Page 2 : Architecture Backend API (`emsi-forum-backend`)](#23-page-2--architecture-backend-api-emsi-forum-backend)
   - [2.4 Page 3 : Application Mobile (`emsi-forum-mobile`)](#24-page-3--application-mobile-emsi-forum-mobile)
   - [2.5 Page 4 : Service RAG Multimodal (`emsi-forum-rag`)](#25-page-4--service-rag-multimodal-emsi-forum-rag)
   - [2.6 Page 5 : Guide DevOps, Environnements & Déploiement](#26-page-5--guide-devops-environnements--déploiement)
   - [2.7 Page 6 : Conventions Git, DoD & Rituels Agile](#27-page-6--conventions-git-dod--rituels-agile)

---

# 🎯 PARTIE 1 — Mise en place de Jira

## 1.1 Configuration du projet & Workflow

### Paramètres recommandés dans Jira
- **Modèle de projet** : `Scrum` (Software Development)
- **Nom du projet** : `EMSI Forum`
- **Clé du projet (Key)** : `EMSI` (les tickets seront numérotés `EMSI-1`, `EMSI-2`, etc.)
- **Colonnes du Board (Workflow)** :
  1. `To Do` (À faire)
  2. `In Progress` (En cours)
  3. `Code Review` (Revue PR GitHub)
  4. `Testing / QA` (Tests, SonarQube, Trivy)
  5. `Done` (Terminé)
- **Composants (Components)** à créer dans *Project Settings → Components* :
  - `backend-api` (`emsi-forum-backend`)
  - `mobile-app` (`emsi-forum-mobile`)
  - `rag-service` (`emsi-forum-rag`)
  - `devops-infra` (Docker, CI/CD, Monitoring, Sécurité, Docs)
- **Labels recommandés** : `fastapi`, `expo`, `rag`, `qdrant`, `docker`, `ci-cd`, `security`, `monitoring`, `documentation`

### Organisation des Sprints
- **Sprint 1 — Socle Backend, Mobile & RAG Multimodal** *(fonctionnalités déjà implémentées à passer en `Done` après vérification)*
- **Sprint 2 — Cartographie 2D/3D, Offres Stages/PFE & Conteneurisation** *(fonctionnalités en cours / à finaliser)*
- **Sprint 3 — Pipelines CI/CD, Qualité, Sécurité & Observabilité** *(DevOps & Documentation)*

---

## 1.2 Epics à créer

Créez ces **5 Epics** dans Jira (*Backlog → Create Epic* ou *Timeline*) :

| Clé suggérée | Nom de l'Epic | Résumé (Summary) | Composant principal |
| :--- | :--- | :--- | :--- |
| **EPIC-1** | `Socle Backend & Auth` | API REST FastAPI, PostgreSQL, Auth JWT/Entra ID, Badges QR, CVthèque, KPIs | `backend-api` |
| **EPIC-2** | `Mobile App & Cartographie` | Application Expo/React Native, navigation par rôles, Scanner QR, Plans 2D/3D | `mobile-app` |
| **EPIC-3** | `Assistant RAG Multimodal` | Moteur RAG FastAPI + Qdrant + Ollama (bge-m3, CLIP, Qwen) + Chat Mobile | `rag-service` |
| **EPIC-4** | `Offres Stages/PFE` | Gestion des offres de stages/PFE et candidatures express (Backend + Mobile) | `backend-api`, `mobile-app` |
| **EPIC-5** | `DevOps, CI/CD & Docs` | Docker, GitHub Actions, SonarQube, Trivy, Tests, Prometheus/Grafana, Jira/Confluence | `devops-infra` |

---

## 1.3 Tickets Jira prêts à copier-coller

> 💡 **Astuce** : Créez d'abord les 5 Epics ci-dessus, puis créez les tickets ci-dessous en copiant-collant le **Titre**, la **Description** et les **Critères d'acceptation**. Les statuts indiqués reflètent l'état réel actuel du code dans le dépôt.

---

### 📦 EPIC 1 : Socle Backend & Auth (`emsi-forum-backend`)

#### Ticket `EMSI-1` — Authentification institutionnelle & SSO Microsoft Entra ID
- **Type** : `Story` | **Epic** : `EPIC-1` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `5` | **Statut initial** : `Done`
- **Composant** : `backend-api` | **Labels** : `fastapi`, `security`
- **Description (à copier)** :
```markdown
En tant qu'étudiant ou administrateur EMSI, je veux pouvoir m'inscrire et me connecter de manière sécurisée avec mon adresse `@emsi-edu.ma` (mot de passe haché ou Microsoft Entra ID) afin d'accéder aux services du Forum.

### Détails techniques
- Fichier : `emsi-forum-backend/src/api/auth.py`
- Hachage des mots de passe avec Argon2 / Bcrypt (`src/core/security.py`).
- Génération d'un JWT (`HS256`) et d'un jeton QR unique `EMSI-2026-<uuid>`.
- Validation stricte du domaine `@emsi-edu.ma` sur `/api/auth/signup` et `/api/auth/microsoft`.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] `POST /api/auth/signup` refuse tout email ne finissant pas par `@emsi-edu.ma`.
- [x] `POST /api/auth/login` retourne un `access_token` Bearer valide.
- [x] `POST /api/auth/microsoft` échange le code OAuth2 via Microsoft Graph API et crée l'utilisateur s'il n'existe pas.
- [ ] À améliorer (dette technique) : déplacer `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT_ID` de `auth.py` vers `.env` / `config.py`.
```

#### Ticket `EMSI-2` — Gestion du Profil Étudiant, CVthèque PDF & Badge QR
- **Type** : `Story` | **Epic** : `EPIC-1` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `5` | **Statut initial** : `Done`
- **Composant** : `backend-api` | **Labels** : `fastapi`
- **Description (à copier)** :
```markdown
En tant qu'étudiant, je veux compléter mon profil ingénieur (filière, promo, site, classe, GitHub, compétences), uploader mon CV PDF et récupérer mon jeton QR unique.

### Détails techniques
- Routeur : `emsi-forum-backend/src/api/profile.py`
- Endpoints : `GET/PUT /api/profile/`, `POST /api/profile/upload-cv`, `DELETE /api/profile/delete-cv`, `GET /api/profile/cv/download`, `GET /api/profile/my-qr-token`.
- Stockage des CVs assainis dans `uploads/cvs/` avec suppression de l'ancien fichier lors du remplacement.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] Seuls les fichiers PDF valides (`application/pdf`) sont acceptés à l'upload.
- [x] Le nom de fichier est assaini contre le Path Traversal.
- [x] Le téléchargement et la suppression de CV fonctionnent pour l'utilisateur authentifié.
```

#### Ticket `EMSI-3` — Catalogue Entreprises, Interactions, Scanner QR, Annonces Push & KPIs
- **Type** : `Story` | **Epic** : `EPIC-1` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `8` | **Statut initial** : `Done`
- **Composant** : `backend-api` | **Labels** : `fastapi`
- **Description (à copier)** :
```markdown
Mettre en place les modules métier du forum côté backend :
- Gestion CRUD des entreprises sponsors et upload de logos (`src/api/entreprise.py`).
- Suivi des visites de stands et dépôts de CV (`src/api/interactions.py`).
- Scan de badges QR et recherche d'étudiant par email (`src/api/badge.py`).
- Enquêtes de satisfaction (`src/api/survey.py`).
- Annonces et notifications push via `exponent-server-sdk` en `BackgroundTasks` (`src/api/announcements.py`).
- Tableau de bord KPIs administrateur (`src/api/admin.py`).
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] Les routes admin (`/api/admin/kpis`, création/suppression entreprise, publication annonce) sont protégées par `get_current_admin`.
- [x] Le scan de badge enregistre l'horodatage et les notes du recruteur dans `badge_scans`.
- [x] L'envoi des notifications push ne bloque pas la réponse HTTP.
```

---

### 📱 EPIC 2 : Application Mobile & Cartographie (`emsi-forum-mobile`)

#### Ticket `EMSI-4` — Navigation par rôles, Auth, Profil & Badge QR Mobile
- **Type** : `Story` | **Epic** : `EPIC-2` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `8` | **Statut initial** : `Done`
- **Composant** : `mobile-app` | **Labels** : `expo`
- **Description (à copier)** :
```markdown
Développer le socle de l'application mobile React Native / Expo SDK 57 avec routage dynamique selon le rôle (`student` vs `admin`/`recruiter`), gestion du thème clair/sombre EMSI, authentification JWT (Zustand + Axios) et écran Profil/Badge QR.

### Détails techniques
- Navigation : `src/navigation/AppNavigator.tsx`, `src/store/authStore.ts`, `src/services/api.ts`.
- Écrans : `LoginScreen.tsx`, `SignupScreen.tsx`, `HomeScreen.tsx`, `ProfileScreen.tsx`, `EnterpriseListScreen.tsx`, `EnterpriseDetailScreen.tsx`, `AnnouncementsScreen.tsx`, `SatisfactionScreen.tsx`, `SettingsScreen.tsx`, `AdminDashboardScreen.tsx`, `ScanBadgeScreen.tsx`.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] L'intercepteur Axios injecte automatiquement le JWT stocké dans `AsyncStorage`.
- [x] Les onglets affichés s'adaptent dynamiquement au rôle (`Accueil`/`Plan` pour étudiant, `Dashboard`/`Scan` pour admin).
- [x] Le mode sombre/clair EMSI est persisté et appliqué à tous les écrans.
```

#### Ticket `EMSI-5` — Cartographie Interactive 2D & Immersion 3D (Spline) + Mise à jour des données
- **Type** : `Story` | **Epic** : `EPIC-2` | **Sprint** : `Sprint 2` | **Assigné** : `Membre 2` | **Story Points** : `5` | **Statut initial** : `In Progress`
- **Composant** : `mobile-app`, `backend-api` | **Labels** : `expo`
- **Description (à copier)** :
```markdown
Finaliser la cartographie multi-niveaux du forum (`Map2DScreen.tsx` et `Map3DScreen.tsx` via `MapNavigator.tsx`) et mettre à jour le jeu de données des entreprises sponsors et coordonnées de stands (`init_db.py` / base PostgreSQL).

### Détails techniques
- Plan 2D (`Map2DScreen.tsx`) : zoom, panoramique (`react-native-image-pan-zoom`), rotation 90°/180°/270°, marqueurs cliquables (`map_pos_x`, `map_pos_y`).
- Plan 3D (`Map3DScreen.tsx`) : WebView vers `EXPO_PUBLIC_SPLINE_SCENE_URL` avec loader, gestion d'erreur et bouton Réessayer.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Tous les stands partenaires ont des coordonnées `map_pos_x` / `map_pos_y` à jour sur `assets/map.jpeg`.
- [ ] La rotation et le zoom sur le plan 2D restent fluides sur iOS et Android.
- [ ] La scène 3D Spline se charge correctement via `EXPO_PUBLIC_SPLINE_SCENE_URL` et affiche un écran de secours hors-ligne.
```

---

### 🤖 EPIC 3 : Assistant RAG Multimodal (`emsi-forum-rag`)

#### Ticket `EMSI-6` — Pipeline d'ingestion multimodale PDF vers Qdrant (`ingestion.py`)
- **Type** : `Story` | **Epic** : `EPIC-3` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `5` | **Statut initial** : `Done`
- **Composant** : `rag-service` | **Labels** : `rag`, `qdrant`
- **Description (à copier)** :
```markdown
Implémenter le script d'ingestion des brochures officielles de l'EMSI (`Brochure-EMSI.pdf`, `Option-IIR.pdf`) dans la base vectorielle Qdrant avec double indexation texte et image.

### Détails techniques
- Fichier : `emsi-forum-rag/backend_rag/src/ingestion.py`
- Extraction texte & images via PyMuPDF (`fitz`).
- Embeddings texte : Ollama (`bge-m3`), vecteur nommé `"text"` (Cosine).
- Embeddings image : SentenceTransformer (`clip-ViT-B-32`), vecteur nommé `"image"` (Cosine).
- Filtrage des icônes décoratives (`MIN_IMG_SIZE = 160`, `MAX_ASPECT_RATIO = 3.5`).
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] La collection Qdrant `emsi_multimodal_rag` est créée avec les deux espaces vectoriels `text` et `image`.
- [x] Les images extraites sont stockées dans `data/extracted_images/`.
- [x] Les métadonnées incluent `source`, `page`, `category` (`general` / `iir`), `type`, `image_filename` et `page_image_filename`.
```

#### Ticket `EMSI-7` — API RAG FastAPI Streaming, Sécurité Prompt Injection & Graphe Qdrant
- **Type** : `Story` | **Epic** : `EPIC-3` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `8` | **Statut initial** : `Done`
- **Composant** : `rag-service` | **Labels** : `rag`, `fastapi`, `qdrant`, `security`
- **Description (à copier)** :
```markdown
Développer l'API RAG multimodale dans `emsi-forum-rag/backend_rag/src/main.py` avec authentification JWT, streaming de la réponse LLM (`qwen3.5:4b` via Ollama), recherche image->image CLIP, routage IIR, protection anti-injection de prompt et dashboard de visualisation Qdrant.

### Détails techniques
- `POST /ask` : vérifie le Bearer JWT (`SECRET_KEY` partagée avec `emsi-forum-backend`), détecte les injections de prompt (`INJECTION_PATTERNS`), exécute Mode A (CLIP image->image) ou Mode B (bge-m3 texte avec routage `IIR_KEYWORDS`), streame la réponse et joint `![Image](...)` alignée sur `SOURCE_REF`.
- `GET /visualize` : dashboard HTML interactif (`vis-network` + Tailwind) affichant les nœuds Qdrant et arêtes de similarité cosinus (> 0.52).
- Suite d'évaluation : `src/test_suite.py` (`test_suite_rag_multimodal.json`, `test_results_report.json`).
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] `/ask` supporte le streaming `text/plain` avec headers de debug (`X-RAG-Mode`, `X-RAG-Retrieved`, `X-RAG-Top-Score`).
- [x] Les tentatives d'injection de prompt sont bloquées avec `X-RAG-Mode: SECURITY_BLOCKED`.
- [x] `/visualize` affiche le graphe des documents indexés et leur payload JSON.
```

#### Ticket `EMSI-8` — Interface Mobile Chat RAG Multimodal (`RagChatScreen.tsx`)
- **Type** : `Story` | **Epic** : `EPIC-3` | **Sprint** : `Sprint 1` | **Assigné** : `Membre 1` | **Story Points** : `5` | **Statut initial** : `Done`
- **Composant** : `mobile-app`, `rag-service` | **Labels** : `expo`, `rag`
- **Description (à copier)** :
```markdown
Intégrer l'assistant IA EMSI dans l'application mobile avec affichage progressif (streaming XHR), envoi d'images depuis la galerie/caméra, rendu Markdown enrichi et suggestions de questions.

### Détails techniques
- Écran : `emsi-forum-mobile/src/screens/forum/RagChatScreen.tsx`
- Service : `emsi-forum-mobile/src/services/ragApi.ts` utilisant `EXPO_PUBLIC_RAG_API_URL` et le JWT de `AsyncStorage`.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [x] Les réponses s'affichent en temps réel chunk par chunk via `XMLHttpRequest.onprogress`.
- [x] L'utilisateur peut joindre une image (encodée en base64) et copier une réponse.
- [x] Les images retournées par le RAG s'affichent correctement dans la bulle de chat.
```

---

### 💼 EPIC 4 : Offres Stages/PFE & Candidatures Express

#### Ticket `EMSI-9` — API Backend Offres Stages/PFE & Candidatures Express (`api/offers.py`)
- **Type** : `Story` | **Epic** : `EPIC-4` | **Sprint** : `Sprint 2` | **Assigné** : `Membre 3` | **Story Points** : `8` | **Statut initial** : `To Do`
- **Composant** : `backend-api` | **Labels** : `fastapi`
- **Description (à copier)** :
```markdown
Créer les modèles SQLAlchemy, schémas Pydantic et routes REST dans `emsi-forum-backend/src/api/offers.py` pour permettre aux entreprises/admins de publier des offres (Stage, PFE, Emploi) et aux étudiants de postuler en 1 clic avec leur CV déjà déposé.

### Détails techniques à implémenter
- Modèles : `Offer` (liée à `Enterprise`) et `Application` (liée à `User` + `Offer`, statut `pending | reviewed | accepted | rejected`).
- Endpoints :
  - `GET /api/offers/` (filtres par type Stage/PFE, entreprise, compétences).
  - `POST /api/offers/` & `DELETE /api/offers/{id}` (Admin/Recruteur).
  - `POST /api/offers/{id}/apply` (Étudiant authentifié avec vérification présence CV).
  - `GET /api/offers/my-applications` (Étudiant) & `GET /api/offers/{id}/applications` (Recruteur/Admin).
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Un étudiant ne peut pas postuler deux fois à la même offre (contrainte d'unicité).
- [ ] Si l'étudiant n'a pas de CV uploadé, l'API renvoie une erreur claire (`400 Bad Request`).
- [ ] Les routes recruteur/admin sont protégées par contrôle de rôle.
- [ ] Routeur enregistré dans `src/main.py` sous `/api`.
```

#### Ticket `EMSI-10` — Écrans Mobile Offres Stages/PFE & Candidature Express
- **Type** : `Story` | **Epic** : `EPIC-4` | **Sprint** : `Sprint 2` | **Assigné** : `Membre 3` | **Story Points** : `5` | **Statut initial** : `To Do`
- **Composant** : `mobile-app` | **Labels** : `expo`
- **Description (à copier)** :
```markdown
Développer les écrans mobiles permettant aux étudiants de consulter les offres de stages/PFE, filtrer par entreprise/mot-clé, postuler en un clic (Candidature Express) et suivre le statut de leurs candidatures.

### Détails techniques à implémenter
- Ajouter les écrans dans `src/screens/forum/` et déclarer les routes dans `src/navigation/types.ts` et `AppNavigator.tsx`.
- Ajouter la gestion/création d'offres côté recruteur/admin si applicable.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] La liste des offres affiche l'entreprise, le type (PFE/Stage), la description et le bouton "Postuler".
- [ ] Le bouton "Candidature Express" déclenche `POST /api/offers/{id}/apply` et affiche un état "Déjà postulé".
- [ ] `npx tsc --noEmit` et `npx expo lint` passent sans erreur.
```

---

### ⚙️ EPIC 5 : DevOps, CI/CD, Qualité, Sécurité & Documentation

#### Ticket `EMSI-11` — Conteneurisation Docker & Orchestration `docker-compose` complète
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 2` | **Assigné** : `Membre 2` | **Story Points** : `8` | **Statut initial** : `To Do`
- **Composant** : `devops-infra` | **Labels** : `docker`
- **Description (à copier)** :
```markdown
Créer les `Dockerfile` optimisés (multi-stage, utilisateur non-root) pour `emsi-forum-backend`, `emsi-forum-rag/backend_rag` (et optionnellement export web `emsi-forum-mobile`), ainsi qu'un fichier `docker-compose.yml` unifié à la racine orchestrant :
- PostgreSQL 16 (avec volume persistant et healthcheck)
- Qdrant (déjà amorcé dans `emsi-forum-rag/backend_rag/docker-compose.yml`)
- Backend FastAPI (`:8000`)
- Backend RAG FastAPI (`:8001` ou port dédié)
- Ollama (ou connexion au host via `host.docker.internal:11434`)
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] `docker compose up --build` démarre l'ensemble de la stack sans erreur.
- [ ] Les variables sensibles proviennent des fichiers `.env` (non commités).
- [ ] Des `HEALTHCHECK` sont définis sur les services critiques (PostgreSQL, Qdrant, APIs).
- [ ] Les volumes persistent `postgres_data`, `qdrant_storage` et `uploads/`.
```

#### Ticket `EMSI-12` — Pipelines CI/CD GitHub Actions (Lint, Tests, Build, Security)
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 1` | **Story Points** : `8` | **Statut initial** : `To Do`
- **Composant** : `devops-infra` | **Labels** : `ci-cd`
- **Description (à copier)** :
```markdown
Mettre en place les workflows GitHub Actions dans `.github/workflows/` pour automatiser l'intégration continue sur chaque Push et Pull Request (`main` / `develop`) :
1. **CI Backend (`emsi-forum-backend`)** : installation `uv`, lint (`ruff`), exécution `pytest`.
2. **CI RAG (`emsi-forum-rag/backend_rag`)** : vérification syntaxe/lint, tests unitaires.
3. **CI Mobile (`emsi-forum-mobile`)** : `npm ci`, `npx tsc --noEmit`, `npx expo lint`.
4. **Build & Scan Docker** : build des images + déclenchement scan Trivy et analyse SonarQube.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Les workflows `.github/workflows/` s'exécutent automatiquement sur chaque PR.
- [ ] Le pipeline échoue si le typecheck TypeScript, le lint ou les tests échouent.
- [ ] Le statut CI est requis pour merger une Pull Request.
```

#### Ticket `EMSI-13` — Suite de Tests Automatisés (Backend Pytest & Mobile)
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 3` | **Story Points** : `5` | **Statut initial** : `To Do`
- **Composant** : `backend-api`, `devops-infra` | **Labels** : `fastapi`, `ci-cd`
- **Description (à copier)** :
```markdown
Mettre en place une suite de tests automatisés avec `pytest` + `httpx` (`TestClient`) pour `emsi-forum-backend` (couvrant `auth`, `profile`, `entreprise`, `badge`, `offers`, `admin`) avec base SQLite/PostgreSQL de test, et intégrer le rapport de couverture XML pour SonarQube.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Tests unitaires et d'intégration couvrant les cas nominaux et erreurs (401, 403, 400).
- [ ] Génération d'un rapport `coverage.xml` exploitable par SonarQube.
- [ ] Exécution documentée de `emsi-forum-rag/backend_rag/src/test_suite.py` pour le RAG.
```

#### Ticket `EMSI-14` — Qualité de code (SonarQube) & Scan de vulnérabilités (Trivy)
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 3` | **Story Points** : `5` | **Statut initial** : `To Do`
- **Composant** : `devops-infra` | **Labels** : `security`, `ci-cd`
- **Description (à copier)** :
```markdown
Configurer l'analyse statique de code avec **SonarQube** (`sonar-project.properties`) et le scan de vulnérabilités des images Docker / dépendances avec **Trivy** :
- Analyse Python (`emsi-forum-backend`, `emsi-forum-rag`) et TypeScript (`emsi-forum-mobile`).
- Scan Trivy sur le filesystem (`trivy fs .`) et les images Docker (`trivy image ...`) bloquant sur les CVE `CRITICAL`/`HIGH`.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Fichier `sonar-project.properties` présent et Quality Gate configurée.
- [ ] Zéro vulnérabilité critique non traitée dans les images Docker et fichiers de dépendances.
- [ ] Correction des secrets/identifiants codés en dur détectés (ex: `MS_CLIENT_SECRET` dans `auth.py`, `CORS allow_origins=["*"]`).
```

#### Ticket `EMSI-15` — Observabilité & Monitoring (Prometheus + Grafana)
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 3` | **Story Points** : `5` | **Statut initial** : `To Do`
- **Composant** : `devops-infra` | **Labels** : `monitoring`, `docker`
- **Description (à copier)** :
```markdown
Instrumenter les APIs FastAPI (`emsi-forum-backend` et `emsi-forum-rag`) avec `prometheus-fastapi-instrumentator` exposant `/metrics`, configurer `prometheus.yml` et créer un dashboard Grafana pour suivre :
- Taux de requêtes HTTP (RPS), codes d'erreur (4xx/5xx) et latence P95/P99.
- Temps de réponse du RAG `/ask` et consommation CPU/RAM des conteneurs (via cAdvisor / Node Exporter).
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Endpoint `/metrics` exposé sur le Backend Principal et le Backend RAG.
- [ ] Services `prometheus` et `grafana` ajoutés au `docker-compose` (ou compose monitoring dédié).
- [ ] Dashboard Grafana exporté en JSON dans le dépôt et documenté sur Confluence.
```

#### Ticket `EMSI-16` — Gouvernance Git (Protection de branches & Templates PR)
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 3` | **Story Points** : `2` | **Statut initial** : `To Do`
- **Composant** : `devops-infra` | **Labels** : `ci-cd`, `documentation`
- **Description (à copier)** :
```markdown
Mettre en place les bonnes pratiques de collaboration Git sur GitHub :
- Protection de la branche `main` (PR obligatoire, 1 reviewer minimum, CI verte requise).
- Création de `.github/pull_request_template.md` incluant la référence au ticket Jira `EMSI-XX` et la checklist de test.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] `.github/pull_request_template.md` commité.
- [ ] Règles de protection de branche activées sur `main`.
```

#### Ticket `EMSI-17` — Mise en place Jira & Documentation Confluence
- **Type** : `Task` | **Epic** : `EPIC-5` | **Sprint** : `Sprint 3` | **Assigné** : `Membre 1` | **Story Points** : `3` | **Statut initial** : `In Progress`
- **Composant** : `devops-infra` | **Labels** : `documentation`
- **Description (à copier)** :
```markdown
Structurer le projet Agile sur Jira (Epics, Sprints, Backlog, Workflow) et rédiger l'espace de documentation technique complet sur Confluence (Architecture, APIs, RAG, DevOps, Runbook). Connecter Jira & Confluence au dépôt GitHub.
```
- **Critères d'acceptation (à copier)** :
```markdown
- [ ] Tous les Epics et tickets des Sprints 1, 2 et 3 sont créés et assignés sur Jira.
- [ ] Les 6 pages de documentation Confluence sont publiées et à jour.
- [ ] L'intégration GitHub ↔ Jira (Smart Commits / liens PR) est fonctionnelle.
```

---

## 1.4 Conventions Git ↔ Jira (Smart Commits)

Pour que Jira relie automatiquement vos branches, commits et Pull Requests (via l'app **GitHub for Jira**) :

- **Format des branches** :
  - Nouvelle fonctionnalité : `feat/EMSI-9-offers-api`
  - Correction de bug : `fix/EMSI-1-entra-env-vars`
  - Tâche DevOps / Infra : `chore/EMSI-11-docker-compose`
- **Format des commits** :
  - `EMSI-9: add Offer and Application models and endpoints`
  - `EMSI-12: add GitHub Actions CI workflow for backend and mobile`
- **Smart Commits Jira** (si activé) :
  - Commenter un ticket depuis un commit : `EMSI-11 #comment Ajout du Dockerfile multi-stage backend`
  - Changer le statut : `EMSI-11 #in-progress` ou `EMSI-11 #done`

---
---

# 📚 PARTIE 2 — Mise en place de Confluence

## 2.1 Arborescence de l'espace Confluence

Créez un nouvel espace Confluence nommé **`EMSI Forum`** (Clé : `EMSIFORUM`), puis créez les pages suivantes dans cet ordre :

```text
📁 EMSI Forum (Page d'accueil — Vue d'ensemble & Architecture)
├── 📄 1. Architecture Backend API (emsi-forum-backend)
├── 📄 2. Application Mobile Expo (emsi-forum-mobile)
├── 📄 3. Service RAG Multimodal (emsi-forum-rag)
├── 📄 4. Guide DevOps, Environnements & Déploiement
└── 📄 5. Gouvernance Git, Sécurité & Rituels Agile
```

> 💡 **Comment copier-coller dans Confluence ?**
> - **Confluence Cloud (éditeur moderne)** : Copiez directement le contenu Markdown de chaque section ci-dessous et collez-le dans une nouvelle page Confluence — les titres, tableaux, listes et blocs de code seront mis en forme automatiquement.
> - **Diagrammes Mermaid** : Dans Confluence Cloud, tapez `/mermaid` (si le plugin Mermaid est installé) et collez le code entre ` ```mermaid ` et ` ``` `, ou collez l'image générée depuis [mermaid.live](https://mermaid.live).
> - **Macros utiles à ajouter après collage** : Tapez `/info` pour encadrer les remarques, `/toc` en haut de page pour la table des matières, `/jira` pour afficher en direct vos tickets Jira dans la page d'accueil !

---

## 2.2 Page 1 : Accueil & Vue d'ensemble (Architecture Globale)

*Copiez tout le bloc ci-dessous dans la page d'accueil de votre espace Confluence :*

```markdown
# 🎓 EMSI Forum — Plateforme Digitale & IA du Forum Entreprises

**Statut du projet :** `En développement actif` | **Clé Jira :** `EMSI` | **Stack :** FastAPI • PostgreSQL • Expo React Native • Qdrant • Ollama

---

## 📌 Objectif du projet

**EMSI Forum** est l'écosystème digital officiel conçu pour moderniser le **Forum Entreprises de l'École Marocaine des Sciences de l'Ingénieur (EMSI)**. Il réunit dans une plateforme unifiée :
1. **Un Backend métier (`emsi-forum-backend`)** : gestion des profils, authentification `@emsi-edu.ma` (classique & Microsoft Entra ID), badges QR, CVthèque PDF, catalogue entreprises, scans recruteurs, notifications push et KPIs.
2. **Une Application Mobile Universelle (`emsi-forum-mobile`)** : interface iOS/Android/Web adaptée par rôle (`student` vs `recruiter`/`admin`), carte interactive 2D/3D et assistant IA intégré.
3. **Un Moteur RAG Multimodal (`emsi-forum-rag`)** : assistant conversationnel officiel répondant en streaming aux questions textuelles et visuelles (images) sur les brochures et filières de l'EMSI.

---

## 👥 Équipe & Responsabilités

| Membre | Périmètre Fonctionnel | Périmètre DevOps |
| :--- | :--- | :--- |
| **Membre 1** | Socle initial + **RAG Multimodal** (`emsi-forum-rag/`, `RagChatScreen.tsx`) | Pipelines CI/CD, **Jira & Confluence** |
| **Membre 2** | Mise à jour des données + **Carte 2D/3D** (`Map2DScreen`, `Map3DScreen`) | `Dockerfile` & `docker-compose` |
| **Membre 3** | **Offres Stages/PFE & Candidatures Express** (`api/offers.py` + écrans) | SonarQube, Trivy, Tests auto, Prometheus/Grafana, PR Git |

---

## 🏛 Architecture Globale du Système

```mermaid
flowchart TB
  subgraph Client ["📱 Client Mobile (React Native / Expo SDK 57)"]
    StudentUI["Espace Étudiant\n(Badge QR, Plan 2D/3D, CV, Offres)"]
    AdminUI["Espace Admin / Recruteur\n(Scanner QR, KPIs, Annonces)"]
    RagUI["Assistant IA EMSI\n(RagChatScreen - Streaming + Image)"]
  end

  subgraph CoreBackend ["⚙️ Backend Principal (FastAPI :8000)"]
    CoreAPI["Auth, Profile, Enterprises, Badge,\nInteractions, Announcements, Survey, Admin"]
  end

  subgraph RagBackend ["🤖 Service RAG Multimodal (FastAPI :8001)"]
    RagAPI["/ask (Streaming SSE/Text)\n/visualize (Graphe Qdrant)"]
    Ingestion["Pipeline Ingestion\n(PyMuPDF + bge-m3 + CLIP)"]
  end

  subgraph DataStores ["💾 Bases de Données & Stockage"]
    Postgres[("PostgreSQL 16\n(Données relationnelles)")]
    Uploads["Stockage Local\n(/uploads/cvs, /uploads/logos)"]
    Qdrant[("Qdrant Vector DB :6333\n(Vecteurs text & image)")]
    Ollama["Ollama Local :11434\n(bge-m3 + qwen3.5:4b)"]
  end

  subgraph External ["☁️ Services Externes"]
    MSGraph["Microsoft Entra ID / Graph API"]
    ExpoPush["Expo Push Gateway"]
    Spline["Spline 3D Cloud"]
  end

  StudentUI & AdminUI -->|REST + JWT| CoreBackend
  RagUI -->|POST /ask + JWT| RagBackend
  StudentUI -->|WebView 3D| Spline

  CoreBackend --> Postgres
  CoreBackend --> Uploads
  CoreBackend -->|OAuth2| MSGraph
  CoreBackend -->|Push| ExpoPush

  RagBackend --> Qdrant
  RagBackend --> Ollama
  Ingestion --> Qdrant
  Ingestion --> Ollama
```

---

## 🔗 Liens Rapides
- **Tableau Jira** : *(Insérer ici le lien ou la macro `/jira` filtrée sur `project = EMSI`)*
- **Documentation API Swagger (Local)** : `http://localhost:8000/docs`
- **Supervision Graphe Qdrant (Local)** : `http://localhost:8001/visualize`
```

---

## 2.3 Page 2 : Architecture Backend API (`emsi-forum-backend`)

*Copiez ce bloc dans la page Confluence `1. Architecture Backend API` :*

```markdown
# ⚙️ Architecture Backend API (`emsi-forum-backend`)

## 1. Stack Technique
- **Langage & Runtime** : Python `>=3.13`, géré avec `uv` (`pyproject.toml`, `uv.lock`)
- **Framework Web** : FastAPI `>=0.143.3` + Uvicorn `>=0.54.0`
- **ORM & Base de données** : SQLAlchemy `>=2.1.5` + PostgreSQL (`psycopg2-binary`, `psycopg`, `asyncpg`) + Alembic `>=1.20.0`
- **Validation** : Pydantic v2 + `pydantic-settings`
- **Sécurité** : `argon2-cffi`, `passlib[bcrypt]`, `python-jose[cryptography]` (JWT `HS256`)
- **Intégrations** : `httpx` (Microsoft Graph API), `exponent-server-sdk` (Notifications Push Expo)

---

## 2. Structure du Code Source

```text
emsi-forum-backend/
├── pyproject.toml
├── .env / .env.example
├── uploads/
│   ├── cvs/                # CVs étudiants (.pdf assainis)
│   └── logos/              # Logos entreprises sponsors
└── src/
    ├── main.py             # App FastAPI, CORS, montage /uploads et routeurs /api
    ├── core/
    │   ├── config.py       # Settings (DATABASE_URL, SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES)
    │   ├── database.py     # Engine SQLAlchemy, SessionLocal, get_db
    │   ├── security.py     # Hachage Argon2, création/vérification JWT
    │   └── init_db.py      # Seeder initial (Admin + entreprise témoin)
    ├── models/             # User, Enterprise, BadgeScan, Interaction, Survey, Announcement
    ├── schemas/            # Validation Pydantic
    └── api/                # Routeurs REST + deps.py (get_current_user, get_current_admin)
```

---

## 3. Modèle Conceptuel des Données

| Table / Modèle | Rôle | Champs clés |
| :--- | :--- | :--- |
| **`users`** (`User`) | Comptes étudiants, recruteurs, admins | `email` (unique), `role` (`student` \| `recruiter` \| `admin`), `filiere`, `promo`, `site`, `classe`, `cv_url`, `github_url`, `skills`, `expo_push_token`, `qr_code_token` |
| **`enterprises`** (`Enterprise`) | Entreprises partenaires & stands | `name`, `category` (`Diamond` \| `Gold` \| `Silver`), `logo_url`, `description`, `target_profiles`, coordonnées carte (`map_pos_x`, `map_pos_y`) |
| **`badge_scans`** (`BadgeScan`) | Historique des scans QR aux stands | `student_id`, `scanned_by_id`, `scanned_at`, `notes`, `location` |
| **`interactions`** (`Interaction`) | Visites de stands & dépôts de CV | `user_id`, `enterprise_id`, `visited`, `cv_dropped` |
| **`surveys`** (`Survey`) | Avis de satisfaction des participants | `user_id`, `rating` (1-5), `feedback`, `created_at` |
| **`announcements`** (`Announcement`) | Annonces officielles diffusées en push | `title`, `message`, `created_at` |

---

## 4. Catalogue des Endpoints REST (`/api`)

| Module | Méthode & Route | Description | Accès |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/signup` | Inscription étudiant (domaine `@emsi-edu.ma` obligatoire) | Public |
| **Auth** | `POST /api/auth/login` | Connexion OAuth2 Form & génération JWT | Public |
| **Auth** | `POST /api/auth/microsoft` | Échange code OAuth2 Microsoft Entra ID + Graph API | Public |
| **Profil** | `GET / PUT /api/profile/` | Lecture et mise à jour du profil utilisateur | Authentifié |
| **Profil** | `POST /api/profile/upload-cv` | Upload CV PDF (remplace l'ancien fichier) | Authentifié |
| **Profil** | `DELETE /api/profile/delete-cv` | Suppression du CV | Authentifié |
| **Profil** | `GET /api/profile/cv/download` | Téléchargement du CV PDF (`FileResponse`) | Authentifié |
| **Profil** | `GET /api/profile/my-qr-token` | Récupération du token QR unique | Authentifié |
| **Entreprises** | `GET /api/enterprises/` | Liste des entreprises partenaires | Authentifié |
| **Entreprises** | `POST / PUT / DELETE /api/enterprises/...` | CRUD entreprises + `POST /upload-logo` | Admin |
| **Badges** | `POST /api/badge/scan` | Enregistrement d'un scan QR étudiant | Admin / Recruteur |
| **Badges** | `GET /api/badge/my-scans` | Historique des scans du recruteur | Admin / Recruteur |
| **Badges** | `GET /api/badge/search-student` | Recherche de secours d'un étudiant par email | Admin / Recruteur |
| **Interactions** | `GET / POST /api/interactions/` | Marquer stand visité / CV déposé | Authentifié |
| **Annonces** | `GET / POST /api/announcements/` | Liste des annonces & diffusion push Expo | Auth / Admin |
| **Annonces** | `PUT /api/announcements/token` | Enregistrement du `expo_push_token` | Authentifié |
| **Enquête** | `GET / POST /api/survey/` | Consultation et soumission de l'avis forum | Authentifié |
| **Admin** | `GET /api/admin/kpis` | Statistiques temps réel (visites, CVs, note moyenne) | Admin |

---

## 5. Points de Sécurité & Dette Technique Identifiée
- **Points forts** : Hachage Argon2 avec migration transparente (`pwd_context.needs_update`), vérification MIME/extension PDF, protection contre Path Traversal, guards RBAC (`get_current_user`, `get_current_admin`).
- **Actions planifiées (Jira)** :
  - Externaliser `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT_ID` de `src/api/auth.py` vers `.env`.
  - Restreindre `allow_origins=["*"]` dans `src/main.py` pour l'environnement de production.
```

---

## 2.4 Page 3 : Application Mobile Expo (`emsi-forum-mobile`)

*Copiez ce bloc dans la page Confluence `2. Application Mobile Expo` :*

```markdown
# 📱 Application Mobile Expo (`emsi-forum-mobile`)

## 1. Stack Technique
- **Framework** : React Native `0.86.3` • React `19.2.3` • Expo SDK `57` • TypeScript `~6.0.3`
- **Navigation** : React Navigation v7 (`native-stack`, `bottom-tabs`, `material-top-tabs`) via `App.jsx` → `src/navigation/AppNavigator.tsx`
- **État global & Réseau** : Zustand `5.0.15` (`src/store/authStore.ts`), Axios (`src/services/api.ts`) + `XMLHttpRequest` streaming (`src/services/ragApi.ts`)
- **Modules natifs & UI** : `expo-camera`, `react-native-qrcode-svg`, `react-native-image-pan-zoom`, `react-native-webview` (Spline 3D), `expo-document-picker`, `expo-image-picker`, `expo-notifications`, `expo-sharing`, `expo-clipboard`

> ⚠️ **Note Architecture** : Un dossier template `app/` et `AGENTS.md` existent dans le dépôt, mais le point d'entrée réel configuré dans `package.json` (`index.js` → `App.jsx`) repose sur **React Navigation** dans `src/navigation/`.

---

## 2. Navigation Dynamique par Rôle

| Rôle (`user.role`) | Onglets Bottom Tab | Écrans Stack associés |
| :--- | :--- | :--- |
| **Non connecté** | *(Stack Auth)* | `LoginScreen`, `SignupScreen`, `ForgotPasswordModal` |
| **Étudiant (`student`)** | `Accueil`, `Plan`, `Entreprises`, `Profil`, `Réglages` | `HomeScreen`, `Map2DScreen`, `Map3DScreen`, `EnterpriseDetailScreen`, `AnnouncementsScreen`, `SatisfactionScreen`, `RagChatScreen` |
| **Admin / Recruteur (`admin`)** | `Entreprises`, `Profil`, `Réglages`, `Dashboard`, `Scan` | `AdminDashboardScreen`, `ScanBadgeScreen`, `EnterpriseDetailScreen`, `AnnouncementsScreen` |

---

## 3. Modules Fonctionnels Clés
- **Badge QR & Profil (`ProfileScreen.tsx`)** : Génération vectorielle du QR code `EMSI-2026-...`, mode luminosité élevée, upload/consultation CV PDF, compétences techniques.
- **Scanner Haute Vélocité (`ScanBadgeScreen.tsx`)** : Caméra `expo-camera` avec verrou anti-double scan, recherche manuelle par email, fiche étudiant + CV en un clic.
- **Cartographie 2D/3D (`MapNavigator.tsx`)** :
  - `Map2DScreen.tsx` : Plan du hall avec zoom, pan, rotation (0°/90°/180°/270°) et marqueurs interactifs.
  - `Map3DScreen.tsx` : Scène 3D interactive chargée depuis `EXPO_PUBLIC_SPLINE_SCENE_URL`.
- **Assistant IA EMSI (`RagChatScreen.tsx`)** : Chat multimodal temps réel (texte + image encodée base64), suggestions rapides, rendu Markdown, copie de réponses et affichage d'images extraites des brochures.
- **Thème EMSI (`ThemeContext.tsx`)** : Support natif Clair / Sombre (`#006b31` / `#6edd8a`) avec polices Google (`Syne`, `Poppins`, `Inter`).
```

---

## 2.5 Page 4 : Service RAG Multimodal (`emsi-forum-rag`)

*Copiez ce bloc dans la page Confluence `3. Service RAG Multimodal` :*

```markdown
# 🤖 Service RAG Multimodal (`emsi-forum-rag/backend_rag`)

## 1. Vue d'ensemble
Le microservice RAG fournit un assistant IA spécialisé sur les brochures officielles de l'EMSI (brochure générale et `Option-IIR.pdf`), capable de traiter **à la fois des requêtes textuelles et des requêtes visuelles (images)**.

---

## 2. Stack IA & Vectorielle
- **API & Serveur** : FastAPI `0.136.1` + Uvicorn (`src/main.py`)
- **Base Vectorielle** : Qdrant (`qdrant-client >= 1.20.0`) sur port `6333` (REST) / `6334` (gRPC)
- **Embeddings Texte** : `bge-m3` via Ollama (`langchain-ollama`) — vecteur nommé `"text"`
- **Embeddings Image** : `clip-ViT-B-32` (`sentence-transformers`) — vecteur nommé `"image"`
- **LLM / VLM de Génération** : `qwen3.5:4b` via Ollama (`num_ctx=8192`, `temperature=0.1`)
- **Extraction PDF** : PyMuPDF (`fitz`) + Pillow (`src/ingestion.py`)

---

## 3. Pipeline d'Ingestion (`src/ingestion.py`)
1. Réinitialisation / création de la collection Qdrant `emsi_multimodal_rag` avec deux espaces vectoriels (`text` et `image`, distance `COSINE`).
2. Extraction du texte page par page et des images intégrées via PyMuPDF.
3. Filtrage des petits visuels/bandeaux (`MIN_IMG_SIZE = 160`, `MAX_ASPECT_RATIO = 3.5`).
4. Sauvegarde des visuels extraits dans `data/extracted_images/` (servis sur `/images`).
5. Calcul par batch des embeddings `bge-m3` (texte) et `clip-ViT-B-32` (images) puis upsert dans Qdrant avec métadonnées (`source`, `page`, `category`, `type`, `image_filename`, `page_image_filename`).

---

## 4. Fonctionnement de l'Endpoint `POST /ask`

```mermaid
flowchart LR
  Req["Requête Mobile\n(question + image_base64?)"] --> Auth["Vérification JWT\n(SECRET_KEY)"]
  Auth --> Guard{"Détection Injection\n(INJECTION_PATTERNS) ?"}
  Guard -->|Oui| Block["Stream Alerte Sécurité\n(X-RAG-Mode: SECURITY_BLOCKED)"]
  Guard -->|Non| Mode{"Image jointe ?"}
  Mode -->|Oui - Mode A| CLIP["CLIP Image->Image\n(seuil >= 0.52) + texte complémentaire"]
  Mode -->|Non - Mode B| BGE["bge-m3 Texte->Texte\n(Routage IIR_KEYWORDS + seuil >= 0.20)"]
  CLIP & BGE --> LLM["Streaming ChatOllama\n(qwen3.5:4b) + alignement SOURCE_REF"]
  LLM --> Out["Réponse streamée + ![Image](url)"]
```

### Routes disponibles
- `POST /ask` : Protégée par Bearer JWT (`SECRET_KEY` partagée avec `emsi-forum-backend`). Retourne un flux `text/plain` avec headers de télémétrie :
  - `X-RAG-Mode` : `BGE_TEXT` | `CLIP_IMG2IMG` | `SECURITY_BLOCKED` | `FALLBACK_EMPTY`
  - `X-RAG-Retrieved` : pages récupérées et scores
  - `X-RAG-Top-Score` : meilleur score cosinus
- `GET /visualize` : Dashboard web interactif (`vis-network`) affichant la topologie sémantique des documents dans Qdrant (nœuds verts = brochure générale, bleus = Option IIR, arêtes si similarité cosinus > `0.52`).

---

## 5. Évaluation & Qualité RAG
- Script d'évaluation : `src/test_suite.py`
- Jeu de tests multimodal : `test_suite_rag_multimodal.json`
- Rapport généré : `test_results_report.json`
```

---

## 2.6 Page 5 : Guide DevOps, Environnements & Déploiement

*Copiez ce bloc dans la page Confluence `4. Guide DevOps, Environnements & Déploiement` :*

```markdown
# 🚀 Guide DevOps, Environnements & Déploiement

## 1. Prérequis Système
- **Python 3.13+** et gestionnaire **`uv`**
- **Node.js 18+** et `npm`
- **PostgreSQL 16+**
- **Docker & Docker Compose** (pour Qdrant et la future stack complète)
- **Ollama** installé en local avec les modèles `bge-m3` et `qwen3.5:4b` (`ollama pull bge-m3 && ollama pull qwen3.5:4b`)

---

## 2. Variables d'Environnement

### A. Backend Principal (`emsi-forum-backend/.env`)
```env
DATABASE_URL=postgresql://postgres:mot_de_passe@localhost:5432/emsi_forum
SECRET_KEY=votre_cle_secrete_jwt_partagee_avec_le_rag
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

### B. Service RAG (`emsi-forum-rag/backend_rag/.env`)
```env
OLLAMA_BASE_URL=http://localhost:11434
EMBEDDING_MODEL=bge-m3
LLM_MODEL=qwen3.5:4b
CLIP_IMAGE_MODEL=clip-ViT-B-32
CLIP_TEXT_MODEL=clip-ViT-B-32-multilingual-v1
QDRANT_HOST=localhost
QDRANT_PORT=6333
QDRANT_COLLECTION_NAME=emsi_multimodal_rag
RAG_K_NEIGHBORS=8
TEXT_SCORE_MIN=0.20
CLIP_IMG2IMG_MIN=0.52
# À ajouter si vérification JWT activée en prod :
SECRET_KEY=meme_cle_secrete_que_emsi_forum_backend
ALGORITHM=HS256
```

### C. Application Mobile (`emsi-forum-mobile/.env`)
```env
# Remplacer par l'IP locale du PC (ex: ipconfig) pour tester sur smartphone physique via Expo Go
EXPO_PUBLIC_API_URL=http://192.168.1.50:8000
EXPO_PUBLIC_RAG_API_URL=http://192.168.1.50:8001
EXPO_PUBLIC_SPLINE_SCENE_URL=https://my.spline.design/spline3dstarterfile-2dxSIuBiX74TLSRBgOrxrb0B/
```

---

## 3. Procédure de Lancement Local (3 services)

1. **Démarrer le Backend Principal (port `8000`)** :
```bash
cd emsi-forum-backend
uv sync
uv run uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

2. **Démarrer Qdrant + Service RAG (ports `6333` & `8001`)** :
```bash
cd emsi-forum-rag/backend_rag
docker compose up -d
uv sync
# Si première installation (indexation des PDFs) :
uv run python src/ingestion.py
# Lancer l'API RAG :
uv run uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

3. **Démarrer l'Application Mobile Expo** :
```bash
cd emsi-forum-mobile
npm install
npx expo start
```

---

## 4. Architecture CI/CD, Qualité & Observabilité (Roadmap DevOps)

| Outil | Rôle dans la chaîne DevOps | Responsable |
| :--- | :--- | :--- |
| **Docker & Compose** | Conteneurisation unifiée (Postgres, Qdrant, Backend, RAG) | Membre 2 |
| **GitHub Actions** | Lint, Typecheck (`tsc`), Tests (`pytest`), Build Docker | Membre 1 |
| **SonarQube** | Analyse statique Python & TypeScript, Quality Gate & Coverage | Membre 3 |
| **Trivy** | Scan CVE des dépendances et images Docker | Membre 3 |
| **Prometheus + Grafana** | Scraping `/metrics` FastAPI & dashboards latence / erreurs / ressources | Membre 3 |
| **Jira & Confluence** | Suivi Agile des Sprints et documentation technique vivante | Membre 1 |
```

---

## 2.7 Page 6 : Conventions Git, DoD & Rituels Agile

*Copiez ce bloc dans la page Confluence `5. Gouvernance Git, Sécurité & Rituels Agile` :*

```markdown
# 🛡️ Gouvernance Git, Sécurité & Rituels Agile

## 1. Workflow Git (GitHub Flow)
- La branche `main` est **protégée** : aucun push direct autorisé.
- Chaque ticket Jira donne lieu à une branche dédiée :
  - `feat/EMSI-<id>-description-courte`
  - `fix/EMSI-<id>-description-courte`
  - `chore/EMSI-<id>-description-courte`
- Toute Pull Request doit :
  1. Mentionner le ticket Jira (`EMSI-XX`) dans le titre et la description.
  2. Passer les checks CI (GitHub Actions + SonarQube + Trivy).
  3. Être relue et approuvée par au moins **1 membre** de l'équipe.

---

## 2. Definition of Done (DoD)
Un ticket Jira ne passe en `Done` que lorsque :
- [ ] Le code est implémenté et testé localement.
- [ ] Pour le mobile : `npx tsc --noEmit` et `npx expo lint` passent sans erreur.
- [ ] Pour le backend/RAG : les tests `pytest` associés passent.
- [ ] Aucun secret ni fichier `.env` n'est commité dans Git.
- [ ] La Pull Request est validée et mergée dans `main`.
- [ ] La documentation Confluence est mise à jour si un endpoint, une variable `.env` ou un composant d'architecture change.

---

## 3. Modèle de Compte-Rendu de Sprint (à dupliquer par Sprint)

### 📅 Sprint Review — Sprint X
- **Objectif du Sprint :** ...
- **Tickets livrés (`Done`) :** *(utiliser `/jira`)*
- **Démo effectuée :**
  - [ ] ...
- **Écarts / Tickets reportés :** ...

### 🔄 Sprint Retrospective — Sprint X
| Ce qui a bien fonctionné (Keep) | Ce qui doit être amélioré (Improve) | Actions décidées (Action Items) |
| :--- | :--- | :--- |
| ... | ... | ... |
```
