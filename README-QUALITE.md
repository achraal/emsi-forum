# 🛡 EMSI Forum — Tests, Qualité de code & Sécurité

Ce guide explique, étape par étape, comment **lancer et vérifier** les trois contrôles qualité du projet :

| Outil | Rôle | Ce qu'il vérifie | Ticket |
| :--- | :--- | :--- | :--- |
| **Pytest** | Tests automatisés | Que l'API backend se comporte comme prévu (cas normaux et cas d'erreur) | `EMSI-14` |
| **SonarQube** | Analyse statique | Bugs, vulnérabilités, mauvaises pratiques, duplications et couverture de tests du code | `EMSI-15` |
| **Trivy** | Scan de sécurité | Vulnérabilités connues (CVE) dans les dépendances et les images Docker, secrets oubliés, Dockerfiles mal configurés | `EMSI-15` |

Les trois s'enchaînent : **Pytest** produit le rapport de couverture `coverage.xml`, que **SonarQube** affiche ; **Trivy** est indépendant.

---

## 📋 Sommaire

1. [Prérequis](#-1-prérequis)
2. [Tests automatisés (Pytest)](#-2-tests-automatisés-pytest)
3. [Analyse de code (SonarQube)](#-3-analyse-de-code-sonarqube)
4. [Scan de sécurité (Trivy)](#-4-scan-de-sécurité-trivy)
5. [Checklist avant une Pull Request](#-5-checklist-avant-une-pull-request)
6. [Dépannage](#-6-dépannage)
7. [État actuel et points restants](#-7-état-actuel-et-points-restants)
8. [Fichiers de configuration](#-8-fichiers-de-configuration)

---

## ✅ 1. Prérequis

| Outil | Pour | Vérification |
| :--- | :--- | :--- |
| [uv](https://docs.astral.sh/uv/) (Python 3.13 installé automatiquement) | Pytest | `uv --version` |
| [Docker Desktop](https://www.docker.com/) démarré | SonarQube et Trivy | `docker info` |

Toutes les commandes se lancent **depuis la racine du dépôt** (`emsi-forum/`), sauf indication contraire.
Elles sont écrites pour **PowerShell** (Windows) ; elles fonctionnent aussi telles quelles dans un terminal Linux/macOS.

> SonarQube et Trivy tournent **dans Docker** : rien d'autre à installer.

---

## 🧪 2. Tests automatisés (Pytest)

### 2.1 Ce qui est testé

Les tests se trouvent dans [`emsi-forum-backend/tests/`](emsi-forum-backend/tests/). Chaque test démarre sur une **base SQLite temporaire et vide** : il n'y a **pas besoin de PostgreSQL** et vos données ne sont jamais modifiées.

| Fichier | Ce qui est vérifié |
| :--- | :--- |
| `conftest.py` | Préparation commune : base isolée, client HTTP, comptes `student` / `admin` / `recruiter`, entreprise de test |
| `test_auth.py` | Inscription (domaine `@emsi-edu.ma` obligatoire, e-mail en double), connexion, accès refusé sans jeton ou avec un jeton invalide (401) |
| `test_profile.py` | Lecture et mise à jour du profil, dépôt / téléchargement / suppression du CV, refus des fichiers non PDF |
| `test_enterprises.py` | Création, modification, suppression d'entreprises par l'admin ; refus pour un étudiant (403) ; entreprise inconnue (404) |
| `test_badge.py` | Scan de badge QR (refusé aux étudiants, token inconnu), historique des scans, recherche d'étudiants |
| `test_offers.py` | Offres de stage/PFE (droits par rôle, filtres, offres désactivées) et Candidature Express (sans CV → 400, double candidature → 409, changement de statut, retrait) |
| `test_admin_interactions_survey.py` | Tableau de bord admin (KPIs), visites de stands, enquête de satisfaction, annonces |
| `test_init_db.py` | Création du compte admin par défaut sans doublon |
| `test_security.py` | Correctifs de sécurité : nom de fichier « piégé » à l'upload (*path traversal*), CORS limité aux origines autorisées |

### 2.2 Lancer les tests

```powershell
cd emsi-forum-backend
uv sync          # installe les dépendances, y compris pytest et pytest-cov (première fois uniquement)
uv run pytest    # lance tous les tests
cd ..
```

**Résultat attendu** (fin de la sortie) :

```text
TOTAL                           853     59    93%
Coverage XML written to file coverage.xml
======================= 52 passed, 1 warning in 15.00s ========================
```

- `52 passed` : tous les tests réussissent. En cas d'échec, pytest affiche `failed` avec le nom du test, la ligne et la valeur obtenue / attendue.
- Le tableau de **couverture** indique, fichier par fichier, le pourcentage de lignes exécutées par les tests ; la colonne `Missing` liste les lignes jamais testées.
- Le fichier `emsi-forum-backend/coverage.xml` est créé : il sera lu par SonarQube (il n'est pas commité, voir `.gitignore`).
- Le `1 warning` (dépréciation interne de `httpx` dans Starlette) est sans conséquence.

### 2.3 Commandes utiles

```powershell
uv run pytest tests/test_offers.py      # un seul fichier
uv run pytest -k apply                  # seulement les tests dont le nom contient "apply"
uv run pytest -x                        # s'arrêter au premier échec
uv run pytest -v                        # afficher le nom de chaque test
```

### 2.4 Suite d'évaluation du RAG

Le service RAG possède son propre banc d'évaluation de bout en bout (`emsi-forum-rag/backend_rag/src/test_suite.py`), qui nécessite Qdrant, Ollama et l'API RAG démarrés. Voir le [README du RAG](emsi-forum-rag/backend_rag/README.md#-suite-dévaluation-du-rag-srctest_suitepy).

---

## 📊 3. Analyse de code (SonarQube)

SonarQube lit le code des trois applications (backend, RAG, mobile) et le rapport de couverture, puis publie un tableau de bord. La configuration est dans [`sonar-project.properties`](sonar-project.properties).

### Étape 1 — Démarrer le serveur SonarQube

```powershell
docker compose --profile quality up -d sonarqube
```

Le service est rangé dans le profil `quality` pour ne pas démarrer avec le reste de l'application (il consomme environ 2 Go de RAM).
Le premier démarrage prend **1 à 3 minutes**. Pour savoir s'il est prêt :

```powershell
docker compose --profile quality ps sonarqube     # attendre "(healthy)"
```

### Étape 2 — Première connexion

1. Ouvrir **http://localhost:9000**
2. Se connecter avec `admin` / `admin` ; SonarQube demande alors de **choisir un nouveau mot de passe**.

> Sur le poste où la configuration a été testée, le mot de passe a déjà été changé : demandez-le à Ayman ou réinitialisez le volume (voir [Dépannage](#-6-dépannage)).

### Étape 3 — Créer un jeton d'analyse

1. En haut à droite : **avatar → My Account → Security**
2. *Generate Tokens* : nom `local-scan`, type **Global Analysis Token**, expiration au choix → **Generate**
3. **Copier le jeton** (il commence par `sqa_` et n'est affiché qu'une seule fois)

> ⚠️ Ce jeton est un secret : ne le commitez pas et ne l'écrivez pas dans un fichier du dépôt.

### Étape 4 — Générer la couverture puis lancer l'analyse

```powershell
# 1) Produire coverage.xml (sinon la couverture affichée sera 0 %)
cd emsi-forum-backend; uv run pytest; cd ..

# 2) Lancer le scanner (depuis la racine du dépôt), en remplaçant <TON_JETON>
docker run --rm --add-host=host.docker.internal:host-gateway -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN=<TON_JETON> -v "${PWD}:/usr/src" sonarsource/sonar-scanner-cli
```

L'analyse dure environ **2 à 3 minutes**. **Résultat attendu** à la fin :

```text
INFO  Parsing report '/usr/src/emsi-forum-backend/coverage.xml'
INFO  ANALYSIS SUCCESSFUL, you can find the results at: http://host.docker.internal:9000/dashboard?id=emsi-forum
INFO  EXECUTION SUCCESS
```

### Étape 5 — Lire le tableau de bord

Ouvrir **http://localhost:9000/dashboard?id=emsi-forum** (attendre quelques secondes que le serveur traite le rapport).

| Indicateur | Signification | Objectif |
| :--- | :--- | :--- |
| **Quality Gate** | Verdict global : `Passed` (vert) ou `Failed` (rouge) selon les seuils de qualité | `Passed` |
| **Security** (Vulnerabilities) | Failles de sécurité dans le code | 0, note A |
| **Reliability** (Bugs) | Erreurs probables (promesse non gérée, appel bloquant…) | 0, note A |
| **Maintainability** (Code Smells) | Code difficile à maintenir | Note A |
| **Coverage** | Part du code exécutée par les tests | ≥ 80 % sur le nouveau code |
| **Duplications** | Code copié-collé | < 3 % sur le nouveau code |
| **Security Hotspots** | Code sensible à relire manuellement (pas forcément une faille) | Tous relus |

- Le menu **Issues** liste chaque problème avec le fichier, la ligne, une explication et la correction recommandée.
- Le projet est découpé en **trois modules** visibles dans l'onglet **Code** : *Backend API*, *Backend RAG* et *Mobile App*.
- Après une correction : relancer l'**Étape 4**. SonarQube compare automatiquement avec l'analyse précédente.

### Étape 6 — Arrêter SonarQube

```powershell
docker compose --profile quality stop sonarqube
```

Les analyses et le mot de passe sont conservés dans des volumes Docker (`sonarqube_data`…) et retrouvés au prochain démarrage.

---

## 🔍 4. Scan de sécurité (Trivy)

Trivy compare les versions des dépendances et des paquets système avec une base publique de vulnérabilités (CVE). Il cherche aussi les secrets oubliés (mots de passe, clés API) et les erreurs de configuration des Dockerfiles. La configuration est dans [`trivy.yaml`](trivy.yaml) :

- seules les vulnérabilités **HIGH** et **CRITICAL** sont signalées ;
- seules celles pour lesquelles **un correctif existe** sont prises en compte (`ignore-unfixed`) ;
- le scan est **bloquant** : code de sortie `1` si au moins une vulnérabilité est trouvée, `0` sinon.

> Au premier lancement, Trivy télécharge sa base de vulnérabilités (~150 Mo). Elle est gardée dans le volume Docker `trivy-cache` : les scans suivants prennent quelques secondes.

### Étape 1 — Scanner les dépendances et la configuration du dépôt

Un composant à la fois (recommandé, plus rapide et plus lisible) :

```powershell
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml emsi-forum-backend
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml emsi-forum-mobile
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml emsi-forum-rag
```

Ou tout le dépôt d'un coup (dernier argument `.`) :

```powershell
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml .
```

Ce scan analyse `uv.lock`, `requirements.txt`, `package-lock.json`, les `Dockerfile`, `docker-compose.yml` et cherche des secrets dans tous les fichiers (hors `node_modules`, `.venv`, `.git`).

### Étape 2 — Scanner l'image Docker du backend

L'image contient en plus le système Debian et Python : il faut la scanner séparément.

```powershell
docker compose build backend
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest image --config trivy.yaml emsi-forum-backend
```

### Étape 3 — Lire le résultat

Trivy affiche un tableau récapitulatif par fichier :

```text
┌────────────┬────────────┬─────────────────┬─────────┬───────────────────┐
│   Target   │    Type    │ Vulnerabilities │ Secrets │ Misconfigurations │
├────────────┼────────────┼─────────────────┼─────────┼───────────────────┤
│ uv.lock    │     uv     │        0        │    -    │         -         │
│ Dockerfile │ dockerfile │        -        │    -    │         0         │
└────────────┴────────────┴─────────────────┴─────────┴───────────────────┘
```

- Que des `0` (ou `-` = non applicable) : **rien à corriger**.
- Sinon, un tableau détaillé suit pour chaque vulnérabilité : paquet (`Library`), identifiant (`CVE-…`), gravité, version installée et **version corrigée** (`Fixed Version`).
- Vérifier le code de sortie de la dernière commande : `echo $LASTEXITCODE` (PowerShell) ou `echo $?` (Linux/macOS). `0` = OK, `1` = vulnérabilités à traiter.

### Étape 4 — Corriger une vulnérabilité

| Où | Commande de correction | Puis |
| :--- | :--- | :--- |
| Backend (`uv.lock`) | `cd emsi-forum-backend; uv lock --upgrade-package <paquet>; cd ..` | `uv run pytest` pour vérifier que rien n'est cassé |
| Mobile (`package-lock.json`) | `cd emsi-forum-mobile; npm update <paquet>; cd ..` | `npx tsc --noEmit` |
| RAG (`uv.lock` + `requirements.txt`) | `cd emsi-forum-rag/backend_rag; uv lock --upgrade-package <paquet>; uv export --no-hashes -o requirements.txt; cd ../..` | Tester l'ingestion et `/ask` |
| Image Docker (paquets Debian) | Reconstruire l'image : `docker compose build --pull backend` (le Dockerfile applique `apt-get upgrade`) | Relancer l'Étape 2 |

Relancer ensuite le scan concerné jusqu'à obtenir `0`.

### Étape 5 — Accepter une exception (cas justifié uniquement)

Si une vulnérabilité ne peut pas être corrigée (faux positif, fonction vulnérable non utilisée, correctif pas encore compatible), l'ajouter à [`.trivyignore`](.trivyignore) **avec une justification et une date de revue** :

```text
CVE-2026-00000  # faux positif : fonction XML non utilisée par l'API — revue le 2027-01-15
```

Une exception doit être validée en revue de Pull Request.

### Option — Enregistrer un rapport

```powershell
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml --exit-code 0 --format json --output trivy-report-backend.json emsi-forum-backend
```

Le fichier `trivy-report-backend.json` est créé à la racine (les fichiers `trivy-report*` sont ignorés par git).

---

## ☑️ 5. Checklist avant une Pull Request

```powershell
# 1. Tests backend
cd emsi-forum-backend; uv run pytest; cd ..
# 2. Typage mobile (si le mobile a été modifié)
cd emsi-forum-mobile; npx tsc --noEmit; cd ..
# 3. Sécurité du composant modifié
docker run --rm -v "${PWD}:/src" -v trivy-cache:/root/.cache -w /src aquasec/trivy:latest fs --config trivy.yaml emsi-forum-backend
# 4. (Optionnel) Analyse SonarQube : voir section 3, étape 4
```

- [ ] `pytest` : tous les tests passent et la couverture ne baisse pas
- [ ] Un test a été ajouté pour chaque nouvelle route ou correction de bug
- [ ] Trivy : `0` vulnérabilité HIGH/CRITICAL sur le composant modifié
- [ ] SonarQube : Quality Gate `Passed`, aucun nouveau bug ni vulnérabilité
- [ ] Aucun secret (mot de passe, jeton, clé) dans le code : uniquement dans les fichiers `.env` non commités

---

## 🧰 6. Dépannage

| Problème | Cause | Solution |
| :--- | :--- | :--- |
| `uv : commande introuvable` | uv n'est pas installé | `powershell -c "irm https://astral.sh/uv/install.ps1 \| iex"` puis rouvrir le terminal |
| `ModuleNotFoundError: No module named 'src'` | Pytest lancé depuis le mauvais dossier | Se placer dans `emsi-forum-backend/` avant `uv run pytest` |
| Couverture à **0 %** dans SonarQube | `coverage.xml` absent ou ancien | Relancer `uv run pytest` dans `emsi-forum-backend` **avant** le scanner |
| SonarQube ne répond pas sur `:9000` | Démarrage pas terminé | Attendre `(healthy)` dans `docker compose --profile quality ps` ; logs : `docker compose --profile quality logs sonarqube` |
| Scanner : `Not authorized` / `401` | Jeton manquant, faux ou expiré | Générer un nouveau jeton (section 3, étape 3) |
| Scanner : `Connection refused` | SonarQube arrêté ou option `--add-host` oubliée | Démarrer SonarQube et reprendre la commande complète |
| Mot de passe admin SonarQube perdu | — | **Supprime toutes les analyses** : `docker compose --profile quality down` puis `docker volume rm emsi-forum_sonarqube_data`, et redémarrer (retour à `admin` / `admin`) |
| Trivy : `context deadline exceeded` | Montage du dossier lent sous Windows | Scanner un seul composant (`emsi-forum-backend`…) au lieu de `.` |
| Trivy : `cannot connect to the Docker daemon` (scan d'image) | Socket Docker non monté | Garder l'option `-v /var/run/docker.sock:/var/run/docker.sock` |
| Backend : `Permission denied` dans `/app/uploads` | Ancien volume créé en root avant le passage en non-root | Le service `uploads-init` corrige les droits au démarrage : `docker compose up -d backend` |

---

## 📌 7. État actuel et points restants

Résultats obtenus lors de la mise en place (décembre 2026) :

| Contrôle | Résultat |
| :--- | :--- |
| Pytest | ✅ **52 tests réussis**, couverture **93 %** |
| SonarQube | ✅ **Quality Gate Passed**, couverture backend reconnue (92,4 %) |
| Trivy — backend (`uv.lock`, `Dockerfile`) | ✅ 0 vulnérabilité HIGH/CRITICAL, 0 mauvaise configuration |
| Trivy — image `emsi-forum-backend` | ✅ 0 vulnérabilité HIGH/CRITICAL (Debian à jour, `pip` retiré, utilisateur non-root) |
| Trivy — mobile (`package-lock.json`) | ✅ 0 vulnérabilité HIGH/CRITICAL |
| Trivy — RAG | ❌ vulnérabilités restantes (voir ci-dessous) |

**À traiter par les responsables des modules concernés :**

- **RAG (`emsi-forum-rag/backend_rag`)** : environ 127 vulnérabilités HIGH/CRITICAL dans `uv.lock` / `requirements.txt` (notamment `pillow`, `pypdf`, `gitpython`, `aiohttp`, `starlette`, `urllib3`, `transformers`), et le conteneur tourne en `root` (règle Trivy `DS-0002`). Tant que ce n'est pas corrigé, le scan de la racine `.` échoue.
- **SonarQube, côté mobile** : promesses non gérées (règle `S9383`) dans plusieurs écrans (`ScanBadgeScreen`, `ProfileScreen`, `AnnouncementsScreen`, `EnterpriseDetailScreen`, `AdminDashboardScreen`…), et vérification de l'origine des messages manquante dans `Map3DScreen.tsx` (règle `S2819`).
- **SonarQube, côté RAG** : utilisation d'une fonction de hachage à vérifier dans `ingestion.py` (règle `S4790`, *Security Hotspot*).

---

## 📁 8. Fichiers de configuration

| Fichier | Rôle |
| :--- | :--- |
| [`emsi-forum-backend/pyproject.toml`](emsi-forum-backend/pyproject.toml) | Dépendances de test (`pytest`, `pytest-cov`) et options pytest / couverture (sections `[tool.pytest.ini_options]` et `[tool.coverage.run]`) |
| [`emsi-forum-backend/tests/`](emsi-forum-backend/tests/) | Suite de tests |
| [`sonar-project.properties`](sonar-project.properties) | Configuration SonarQube : 3 modules, sources, exclusions, chemin de `coverage.xml` |
| [`docker-compose.yml`](docker-compose.yml) | Service `sonarqube` (profil `quality`) et service `uploads-init` |
| [`trivy.yaml`](trivy.yaml) | Configuration Trivy : gravités, scanners, dossiers ignorés, code de sortie bloquant |
| [`.trivyignore`](.trivyignore) | Exceptions de vulnérabilités acceptées (avec justification) |
| [`emsi-forum-backend/Dockerfile`](emsi-forum-backend/Dockerfile) | Image durcie : multi-stage, non-root, paquets à jour, `HEALTHCHECK` |
