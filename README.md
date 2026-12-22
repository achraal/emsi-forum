# 🎓 EMSI Forum — Plateforme Digitale du Forum Entreprises

<div align="center">

![EMSI Forum Banner](https://img.shields.io/badge/EMSI-Forum_Entreprises_2026-006b31?style=for-the-badge&logo=mortarboard&logoColor=white)
<br/>

[![FastAPI](https://img.shields.io/badge/FastAPI-0.143+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.13+-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Qdrant](https://img.shields.io/badge/Qdrant-Vector_DB-DC244C?style=flat-square&logo=qdrant&logoColor=white)](https://qdrant.tech)
[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactnative.dev)
[![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white)](https://expo.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./emsi-forum-mobile/LICENSE)

<p align="center">
  <b>Écosystème digital tout-en-un pour le Forum Entreprises de l'École Marocaine des Sciences de l'Ingénieur (EMSI).</b>
  <br />
  Badges QR interactifs, CVthèque dématérialisée, plans 2D &amp; 3D Three.js, assistant IA RAG multimodal, notifications push et tableau de bord décisionnel.
</p>

[Fonctionnalités](#-fonctionnalités-clés) • [Architecture](#-architecture-globale) • [Démarrage Rapide](#-démarrage-rapide) • [Variables d'Environnement](#-variables-denvironnement) • [Documentation Sous-Projets](#-documentation-détaillée)

---

</div>

## 📌 À propos du projet

Le **Forum Entreprises EMSI** est un carrefour annuel d'insertion professionnelle reliant des milliers d'élèves ingénieurs aux entreprises technologiques nationales et internationales.

Cette solution repose sur **trois briques interconnectées** orchestrées via Docker Compose :
1. **Backend Principal (`emsi-forum-backend`, FastAPI & PostgreSQL 16)** : gestion des profils, authentification institutionnelle (`@emsi-edu.ma` + Microsoft Entra ID), jetons QR uniques (`EMSI-2026-<uuid>`), CVthèque PDF, catalogue des stands géolocalisés et notifications push Expo.
2. **Service RAG Multimodal (`emsi-forum-rag/backend_rag`, FastAPI, Qdrant, Ollama & CLIP)** : assistant conversationnel multimodal en streaming permettant d'interroger les brochures de l'EMSI par texte ou par image (embeddings texte `bge-m3`, génération `qwen3.5:4b`, recherche visuelle `clip-ViT-B-32`).
3. **Application Mobile (`emsi-forum-mobile`, React Native & Expo SDK 58)** : badge QR dématérialisé, plan 2D interactif et scène 3D Three.js synchronisée avec les stands, dépôt de CV, chat RAG multimodal (`RagChatScreen`), et espace recruteur/admin avec scanner de badges et KPIs en temps réel.

---

## ✨ Fonctionnalités Clés

### 👨‍🎓 Pour les Élèves Ingénieurs
- **Authentification Sécurisée** : Connexion classique ou SSO Microsoft Entra ID réservée aux adresses institutionnelles `@emsi-edu.ma`.
- **Badge Numérique Unique** : Badge QR Code dynamique avec mode luminosité maximale pour un scan fluide aux stands.
- **Cartographie Interactive 2D & 3D** :
  - **Plan 2D (`Map2DScreen`)** : Navigation interactive des stands (`assets/map.jpeg`) avec zoom, panoramique, rotation à 90° et marqueurs synchronisés sur `map_pos_x` / `map_pos_y`.
  - **Vue 3D (`Map3DScreen`)** : Scène 3D interactive générée dynamiquement avec **Three.js** (`WebView` sur mobile / `iframe` sur Web) à partir des positions des stands en base.
- **Assistant IA RAG Multimodal (`RagChatScreen`)** : Questions en langage naturel et recherche par photo sur les brochures officielles de l'EMSI avec réponses en streaming et images associées.
- **Offres Stages/PFE & Candidature Express (`OffersScreen`)** : Consultation des offres (PFE, Stage, Emploi) avec recherche et filtres, candidature en 1 clic avec le CV déjà déposé (état « Déjà postulé ») et suivi du statut dans `MyApplicationsScreen` (*En attente, Consultée, Acceptée, Refusée*).
- **Catalogue d'Entreprises & CVthèque** : Fiches détaillées (*Diamond, Gold, Silver*), dépôt/mise à jour de CV PDF, liens GitHub/LinkedIn, compétences clés, suivi des visites et enquête de satisfaction sur 5 étoiles.

### 💼 Pour les Recruteurs & Administrateurs
- **Scanner Haute Vélocité** : Scan direct par caméra des badges QR étudiants avec prévention des doublons, recherche manuelle par e-mail et consultation instantanée du CV.
- **Gestion des Offres & Candidatures** : Publication/suppression d'offres liées aux entreprises, consultation des candidats (CV PDF, message) et mise à jour du statut de chaque candidature (`OfferApplicationsScreen`, API `/api/offers`).
- **Historique des Rencontres** : Suivi horodaté des étudiants rencontrés avec prise de notes contextuelles.
- **Diffusion d'Annonces Push** : Envoi de notifications push instantanées à tous les participants équipés de l'application mobile.
- **Tableau de Bord & KPIs** : Nombre total d'étudiants inscrits/présents, volume de CVs déposés, indice de satisfaction moyen et classement en temps réel des stands les plus visités.

---

## 🏛 Architecture Globale

```mermaid
flowchart TB
  subgraph MobileApp ["📱 Client Mobile (React Native / Expo SDK 58)"]
    UI_Student["Espace Étudiant\n(Badge QR, Plans 2D/3D Three.js, CV)"]
    UI_RAG["Assistant RAG Multimodal\n(RagChatScreen - Texte & Image)"]
    UI_Admin["Espace Admin & Recruteur\n(Scanner Caméra, KPIs, Annonces)"]
    Store["Zustand Store + Axios / XHR Streaming"]
  end

  subgraph BackendAPI ["⚙️ Backend Principal (FastAPI :8000)"]
    AuthRouter["Module Auth\n(Argon2, JWT, SSO Microsoft Entra)"]
    BadgeRouter["Module Badge & Scans\n(QR Verification, Audit Log)"]
    EntrepriseRouter["Module Entreprises & Interactions\n(Stands 2D/3D, Logos, CV Drop)"]
    AdminRouter["Module Dashboard & KPIs\n(Statistiques, Enquêtes)"]
    PushService["Service Push Notifications\n(Exponent Server SDK)"]
  end

  subgraph RagAPI ["🤖 Service RAG Multimodal (FastAPI :8001)"]
    RagRouter["Endpoint /ask (Streaming) & /images\n(Vérification JWT, Anti Prompt-Injection)"]
    Ingestion["Ingestion Multimodale\n(PDF -> Chunks + Images)"]
  end

  subgraph StorageServices ["💾 Données & Stockage"]
    DB[(PostgreSQL 16)]
    Qdrant[(Qdrant Vector DB :6333)]
    StaticFiles["Fichiers Médias\n(uploads/cvs, uploads/logos, data/extracted_images)"]
  end

  subgraph ExternalAI ["☁️ Services Externes & IA Locale"]
    Ollama["Ollama Host (:11434)\n(bge-m3 + qwen3.5:4b)"]
    CLIP["CLIP Local\n(clip-ViT-B-32)"]
    MSGraph["Microsoft Graph API / Azure AD"]
    ExpoPushGateway["Expo Push Notification Gateway"]
  end

  UI_Student -->|REST API + JWT| BackendAPI
  UI_Admin -->|REST API + JWT| BackendAPI
  UI_RAG -->|HTTP Streaming + JWT| RagAPI

  BackendAPI -->|OAuth 2.0| MSGraph
  BackendAPI -->|BackgroundTasks| ExpoPushGateway
  ExpoPushGateway -.->|Push Notifications| MobileApp
  BackendAPI --> DB
  BackendAPI --> StaticFiles

  RagAPI --> Qdrant
  RagAPI --> Ollama
  RagAPI --> CLIP
  RagAPI --> StaticFiles
```

---

## 📂 Structure du Répertoire

```text
emsi-forum/
├── README.md                          # Documentation principale du monorepo
├── docker-compose.yml                 # Orchestration PostgreSQL, Backend, Qdrant & RAG
├── .env.example                       # Variables requises pour Docker Compose
├── .gitignore                         # Règles Git globales
├── JIRA_CONFLUENCE_GUIDE.md           # Guide tickets Jira, conventions Git & Confluence
├── TODO.md                            # Répartition équipe (fonctionnel & DevOps)
├── emsi-forum-backend/                # Backend REST API (FastAPI :8000)
│   ├── Dockerfile                     # Image Docker Python 3.13 + uv
│   ├── .dockerignore                  # Exclusions build Docker backend
│   ├── .env.example                   # Template variables backend
│   ├── pyproject.toml                 # Dépendances Python (uv)
│   ├── README.md                      # Documentation détaillée du backend
│   ├── uploads/                       # Fichiers médias persistés (CVs, logos)
│   └── src/
│       ├── main.py                    # Point d'entrée FastAPI & CORS
│       ├── seed.py                    # Initialisation admin + coordonnées des stands
│       ├── api/                       # Routeurs REST (auth, badge, profile, admin, etc.)
│       ├── core/                      # Config Pydantic, DB PostgreSQL, sécurité, init_db
│       ├── models/                    # Modèles SQLAlchemy
│       └── schemas/                   # Schémas Pydantic
├── emsi-forum-rag/
│   └── backend_rag/                   # Service RAG Multimodal (FastAPI :8001)
│       ├── Dockerfile                 # Image Docker Python 3.13 + CLIP préchargé
│       ├── .dockerignore              # Exclusions build Docker RAG
│       ├── .env.example               # Template variables RAG
│       ├── pyproject.toml             # Dépendances IA / Qdrant / LangChain
│       ├── README.md                  # Documentation du service RAG
│       ├── data/                      # Brochures PDF & images extraites
│       └── src/
│           ├── main.py                # API RAG streaming (/ask) & images statiques
│           ├── ingestion.py           # Indexation multimodale PDF -> Qdrant
│           └── test_suite.py          # Suite d'évaluation RAG
└── emsi-forum-mobile/                 # Application Mobile (React Native / Expo SDK 58)
    ├── App.jsx                        # Point d'entrée & chargement des polices
    ├── app.json                       # Configuration Expo & permissions
    ├── package.json                   # Dépendances React Native & scripts Expo
    ├── .env.example                   # Template variables client mobile
    ├── README.md                      # Documentation détaillée du client mobile
    └── src/
        ├── context/                   # Contexte de thème (Mode Clair / Sombre EMSI)
        ├── navigation/                # React Navigation (Tabs, Stacks, Role Guard)
        ├── screens/                   # Écrans (Auth, Forum, RagChat, Plans 2D/3D, Profil, Admin)
        ├── services/                  # Clients API (api.ts & ragApi.ts)
        └── store/                     # État global Zustand (authStore.ts)
```

---

## 🚀 Démarrage Rapide

### Option A — Avec Docker Compose (Recommandé pour Backend, PostgreSQL, Qdrant & RAG)

#### Prérequis
- [Docker & Docker Compose](https://www.docker.com/)
- Pour le service RAG (`--profile rag`) : [Ollama](https://ollama.com/) installé sur la machine hôte avec les modèles `bge-m3` et `qwen3.5:4b` (`ollama pull bge-m3 && ollama pull qwen3.5:4b`)

```bash
# 1. Créer le fichier .env à la racine et définir POSTGRES_PASSWORD et SECRET_KEY
cp .env.example .env

# 2. Lancer PostgreSQL + Backend API (port 8000, seed automatique des stands et des offres de démo inclus)
docker compose up --build

# OU lancer également Qdrant (port 6333) et l'API RAG Multimodal (port 8001)
docker compose --profile rag up --build
```

> **Note RAG** : Si la collection Qdrant `emsi_multimodal_rag` est vide au premier démarrage, lancez l'ingestion une fois dans le conteneur ou en local :
> `docker compose --profile rag exec rag python -m src.ingestion`

---

### Option B — Lancement Local Manuel

#### Prérequis
- [Python 3.13+](https://www.python.org/) et [uv](https://docs.astral.sh/uv/)
- [Node.js 18+](https://nodejs.org/) et `npm`
- [PostgreSQL 16](https://www.postgresql.org/) en cours d'exécution
- [Qdrant](https://qdrant.tech/) + [Ollama](https://ollama.com/) (`bge-m3` et `qwen3.5:4b`) pour le service RAG
- Smartphone avec [Expo Go](https://expo.dev/go) (ou émulateur Android / simulateur iOS)

#### 1. Backend Principal (`emsi-forum-backend`)

```bash
cd emsi-forum-backend
cp .env.example .env   # Configurer DATABASE_URL et SECRET_KEY

uv sync
# Activer l'environnement : .venv\Scripts\activate (Windows) ou source .venv/bin/activate (Linux/macOS)

# Initialiser l'admin par défaut et les coordonnées des stands
uv run python -m src.seed

# Lancer le serveur de développement
uv run uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

> **Swagger UI** : [http://localhost:8000/docs](http://localhost:8000/docs)

**Endpoints Offres Stages/PFE (`src/api/offers.py`)** :

| Méthode | Route | Accès |
| :--- | :--- | :--- |
| `GET` | `/api/offers/?offer_type=&enterprise_id=&q=&skills=` | Authentifié |
| `GET` | `/api/offers/{id}` | Authentifié |
| `POST` / `PUT` / `DELETE` | `/api/offers/` · `/api/offers/{id}` | Admin / Recruteur |
| `POST` / `DELETE` | `/api/offers/{id}/apply` (CV obligatoire, 1 candidature par offre) | Étudiant |
| `GET` | `/api/offers/my-applications` | Étudiant |
| `GET` | `/api/offers/{id}/applications` | Admin / Recruteur |
| `PATCH` | `/api/offers/applications/{id}` (`pending`, `reviewed`, `accepted`, `rejected`) | Admin / Recruteur |

#### 2. Service RAG Multimodal (`emsi-forum-rag/backend_rag`)

```bash
cd emsi-forum-rag/backend_rag
cp .env.example .env

uv sync
# Indexer les brochures PDF dans Qdrant (prérequis : Qdrant + Ollama actifs)
uv run python -m src.ingestion

# Lancer l'API RAG
uv run uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

#### 3. Application Mobile (`emsi-forum-mobile`)

```bash
cd emsi-forum-mobile
cp .env.example .env   # Renseigner l'IP locale du PC (pas localhost pour un téléphone physique)

npm install
npx expo start
```

Puis flashez le QR Code avec **Expo Go**, ou appuyez sur `a` (Android), `i` (iOS) ou `w` (Web).

---

## 🛡 Qualité & Sécurité (Tests, SonarQube, Trivy)

> 📘 **Guide complet pas à pas** (lecture des résultats, correction, dépannage) : [README-QUALITE.md](README-QUALITE.md)

### 1. Tests automatisés (`pytest`)
```bash
cd emsi-forum-backend
uv sync
uv run pytest        # 52 tests, couverture ~93 %, génère coverage.xml
```
Détail des fichiers de tests : [README du backend](emsi-forum-backend/README.md#-tests-automatisés).

### 2. SonarQube (analyse statique + couverture)
Configuration : [`sonar-project.properties`](sonar-project.properties) — 3 modules (Backend API, Backend RAG, Mobile App).

```bash
# a) Démarrer SonarQube (profil "quality", ~2 min au premier lancement) -> http://localhost:9000
docker compose --profile quality up -d sonarqube

# b) Première connexion : admin / admin, puis choisir un nouveau mot de passe.
#    My Account > Security > Generate Token (type "Global Analysis Token") -> copier le jeton

# c) Générer la couverture puis lancer l'analyse (depuis la racine du dépôt)
cd emsi-forum-backend && uv run pytest && cd ..
docker run --rm --add-host=host.docker.internal:host-gateway \
  -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN=<VOTRE_JETON> \
  -v "${PWD}:/usr/src" sonarsource/sonar-scanner-cli
```
Résultat : `EXECUTION SUCCESS`, puis tableau de bord sur http://localhost:9000/dashboard?id=emsi-forum (Quality Gate, bugs, vulnérabilités, couverture, duplications).

> Sous PowerShell, remplacer les `\` de fin de ligne par des backticks `` ` `` (ou tout mettre sur une ligne).

### 3. Trivy (vulnérabilités, secrets, mauvaises configurations)
Configuration : [`trivy.yaml`](trivy.yaml) (bloquant sur `HIGH`/`CRITICAL` corrigeables) et [`.trivyignore`](.trivyignore) pour les exceptions justifiées.

```bash
# a) Dépendances + secrets + Dockerfiles/compose du dépôt
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src \
  aquasec/trivy:latest fs --config trivy.yaml .

# b) Image Docker du backend (après docker compose build backend)
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src \
  aquasec/trivy:latest image --config trivy.yaml emsi-forum-backend
```
Code de sortie `0` = aucune vulnérabilité HIGH/CRITICAL corrigeable ; `1` = vulnérabilités à traiter (tableau affiché).
Pour cibler un seul composant : remplacer `.` par `emsi-forum-backend`, `emsi-forum-mobile` ou `emsi-forum-rag`.

**État au dernier scan** : `emsi-forum-backend` (dépendances + image) et `emsi-forum-mobile` → **0 vulnérabilité HIGH/CRITICAL**. `emsi-forum-rag` → vulnérabilités restantes à corriger par l'équipe RAG (montées de version `pillow`, `pypdf`, `gitpython`, `aiohttp`, `starlette`… dans `uv.lock` / `requirements.txt`, et `USER` non-root dans son `Dockerfile`) : le scan de la racine `.` échouera donc tant que ce n'est pas fait.

> Le premier scan télécharge la base de vulnérabilités (~150 Mo, mise en cache dans le volume `trivy-cache`). Sous Windows, le montage du dossier est lent à cause de `node_modules` : d'où `--timeout 20m`.

---

## 🔑 Variables d'Environnement

### Racine (`.env` pour `docker-compose.yml`)

| Variable | Description | Exemple |
| :--- | :--- | :--- |
| `POSTGRES_PASSWORD` | Mot de passe de la base PostgreSQL Docker | `change_me` |
| `SECRET_KEY` | Clé secrète JWT partagée entre `backend` et `rag` | `change_me_longue_valeur_aleatoire` |
| `CORS_ORIGINS` *(optionnel)* | Origines web autorisées par le backend, séparées par des virgules | `http://localhost:8081,http://localhost:19006` |
| `MS_CLIENT_ID` / `MS_CLIENT_SECRET` / `MS_TENANT_ID` *(optionnels)* | Identifiants Microsoft Entra ID pour le SSO (jamais dans le code) | — / — / `common` |

### Backend Principal (`emsi-forum-backend/.env`)

| Variable | Description | Exemple |
| :--- | :--- | :--- |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL | `postgresql://postgres:mot_de_passe@localhost:5432/emsi_forum` |
| `SECRET_KEY` | Clé secrète pour signature JWT | `remplacer_par_une_cle_secrete_aleatoire` |
| `ALGORITHM` | Algorithme de chiffrement JWT | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Durée de validité du token JWT | `1440` (24 heures) |
| `CORS_ORIGINS` | Origines web autorisées (les apps natives ne sont pas concernées) | `http://localhost:8081,http://localhost:19006` |
| `MS_CLIENT_ID` / `MS_CLIENT_SECRET` / `MS_TENANT_ID` | SSO Microsoft Entra ID (vides si non utilisé) | — / — / `common` |

### Service RAG (`emsi-forum-rag/backend_rag/.env`)

| Variable | Description | Exemple |
| :--- | :--- | :--- |
| `OLLAMA_BASE_URL` | URL du serveur Ollama | `http://localhost:11434` |
| `EMBEDDING_MODEL` | Modèle d'embedding texte Ollama | `bge-m3` |
| `LLM_MODEL` | Modèle de génération Ollama | `qwen3.5:4b` |
| `CLIP_IMAGE_MODEL` | Modèle CLIP pour embeddings visuels | `clip-ViT-B-32` |
| `QDRANT_HOST` | Hôte Qdrant | `localhost` |
| `QDRANT_PORT` | Port REST Qdrant | `6333` |
| `QDRANT_COLLECTION_NAME` | Nom de la collection vectorielle | `emsi_multimodal_rag` |
| `RAG_K_NEIGHBORS` | Nombre de voisins récupérés | `8` |
| `TEXT_SCORE_MIN` | Seuil minimal de score texte | `0.20` |
| `CLIP_IMG2IMG_MIN` | Seuil minimal de similarité visuelle | `0.52` |
| `SECRET_KEY` | Clé JWT (optionnel en dev local, requis avec auth prod) | `remplacer_par_la_meme_cle_que_le_backend` |
| `ALGORITHM` | Algorithme JWT | `HS256` |

### Mobile (`emsi-forum-mobile/.env`)

| Variable | Description | Exemple |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_API_URL` | URL du backend principal (IP locale en Wi-Fi) | `http://192.168.1.50:8000` |
| `EXPO_PUBLIC_RAG_API_URL` | URL du service RAG Multimodal | `http://192.168.1.50:8001` |

---

## 📚 Documentation Détaillée

- 🔗 **[Documentation Backend](./emsi-forum-backend/README.md)** : Schémas PostgreSQL, endpoints REST, SSO Microsoft Entra ID, gestion des uploads CV.
- 🔗 **[Documentation Mobile](./emsi-forum-mobile/README.md)** : Navigation par rôles, scanner QR, thèmes clair/sombre, plans 2D/3D.
- 🔗 **[Documentation RAG](./emsi-forum-rag/backend_rag/README.md)** : Architecture du service RAG.
- 🔗 **[Guide Jira & Confluence](./JIRA_CONFLUENCE_GUIDE.md)** : Tickets Agile, Smart Commits, conventions de branches et Pull Requests.

---

## 👥 Auteur & Équipe

Développé pour l'**École Marocaine des Sciences de l'Ingénieur (EMSI)** — **Forum Entreprises EMSI 2026**.

- **Auteur initial** : [achraal](https://github.com/achraal) (`achrafbenagri28@gmail.com`)
- Répartition des périmètres dans [TODO.md](./TODO.md).

---

## 📄 Licence

Ce projet est sous licence MIT — consultez le fichier [LICENSE](./emsi-forum-mobile/LICENSE) pour plus d'informations.
