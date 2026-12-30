# CI/CD avec GitHub Actions : EMSI Forum

**Ticket Jira :** EMSI-12 · **Dépôt :** [achraal/emsi-forum](https://github.com/achraal/emsi-forum) · **Mis à jour le :** 30/12/2026

Ce document décrit le pipeline CI/CD du projet, la façon de le mettre en place et les preuves à présenter pour sa validation.

## 1. Objectif

À chaque Pull Request, GitHub vérifie automatiquement que le code est correct, testé et sans faille connue dans le backend. Après la fusion dans `main`, l'image Docker du backend qui a passé ces contrôles est publiée.

- **CI (intégration continue)** : lint, tests, typage, build et scans de sécurité.
- **CD (livraison continue)** : publication de l'image validée sur GitHub Container Registry (GHCR). Le déploiement sur un serveur n'est pas inclus.

## 2. Vue d'ensemble

```mermaid
flowchart LR
  PR["Pull Request ou push sur main"] --> B["Backend<br/>Ruff + pytest"]
  PR --> R["RAG<br/>Ruff + syntaxe"]
  PR --> M["Mobile<br/>tsc + export web"]
  PR --> S["Trivy<br/>3 sous-projets"]
  B --> D["Docker<br/>build + démarrage + scan"]
  D --> P["Publication GHCR<br/>push sur main uniquement"]
  R --> P
  M --> P
  S --> P
```

| Job | Ce qu'il vérifie | Il échoue si |
| :--- | :--- | :--- |
| **Backend** | Ruff, 52 tests `pytest`, couverture | une erreur Ruff, un test en échec ou une couverture sous 80 % |
| **RAG** | Ruff, syntaxe Python, cohérence de `uv.lock` | une erreur de code ou un fichier de verrouillage obsolète |
| **Mobile** | `npm ci`, types TypeScript, export web Expo | une erreur de type ou de compilation |
| **Trivy** | CVE, secrets et mauvaises configurations | une faille HIGH/CRITICAL corrigeable dans le backend (mobile et RAG : rapport seul, voir § 7) |
| **Docker** | build, démarrage avec PostgreSQL, réponse de l'API, scan de l'image | l'API ne démarre pas, une route protégée répond sans jeton, ou l'image est vulnérable |
| **Publication** | envoi de l'image sur GHCR | un des jobs précédents a échoué |

## 3. Prérequis : corriger le typage mobile

Au 30/12/2026, `npx tsc --noEmit` renvoie **18 erreurs** sur `main`. Sans correction, le job Mobile échoue et bloque la publication. Il y a deux causes :

1. **12 erreurs** : la propriété `backgroundColor` n'existe plus sur `StatusBar` dans la version de React Native utilisée.
2. **6 erreurs** : des fichiers du modèle Expo de départ importent `expo-router`, qui n'est pas installé, ou des fichiers CSS non typés. Aucun écran de l'application n'utilise ces fichiers.

Dans Git Bash, depuis la racine du dépôt :

```bash
git switch main && git pull
git switch -c chore/EMSI-12-github-actions

cd emsi-forum-mobile
npm ci

# 1. Retirer la propriété supprimée
sed -i -E '/^\s*backgroundColor=\{colors\.surface\}\s*$/d; s/(<StatusBar barStyle="dark-content") backgroundColor=\{COLORS\.surface\}/\1/' $(grep -rl '<StatusBar' src)

# 2. Supprimer les fichiers inutilisés du modèle Expo
git rm -r src/components src/hooks src/constants src/global.css

# 3. Vérifier : la commande ne doit rien afficher
npx tsc --noEmit
cd ..
```

Contrôler ensuite les modifications avec `git diff` et l'affichage de l'application avant de valider.

## 4. Mise en place du workflow

Créer le fichier `.github/workflows/ci-cd.yml` à la racine du dépôt avec ce contenu :

```yaml
name: CI/CD

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:

# Droits minimaux par défaut ; seul le job de publication en reçoit davantage.
permissions:
  contents: read

# Un nouveau push sur une PR annule l'exécution précédente devenue inutile.
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  backend:
    name: Backend (lint + tests)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    defaults:
      run:
        working-directory: emsi-forum-backend
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10.4.2
      - name: Installer les dépendances
        run: uv sync --frozen
      - name: Lint (Ruff, erreurs bloquantes)
        run: uvx ruff check --select E9,F63,F7,F82 src tests
      - name: Tests et couverture (échec sous 80 %)
        run: uv run --frozen pytest --cov-fail-under=80
      - name: Conserver le rapport de couverture
        uses: actions/upload-artifact@v7
        with:
          name: coverage-backend
          path: emsi-forum-backend/coverage.xml

  rag:
    name: RAG (lint + syntaxe)
    runs-on: ubuntu-latest
    timeout-minutes: 5
    defaults:
      run:
        working-directory: emsi-forum-rag/backend_rag
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10.4.2
      - name: Lint (Ruff, erreurs bloquantes)
        run: uvx ruff check --select E9,F63,F7,F82 src
      - name: Vérifier la syntaxe Python
        run: uv run --no-project python -m compileall -q src
      - name: Vérifier que uv.lock correspond à pyproject.toml
        run: uv lock --check

  mobile:
    name: Mobile (types + build web)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    defaults:
      run:
        working-directory: emsi-forum-mobile
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: emsi-forum-mobile/package-lock.json
      - name: Installer les dépendances
        run: npm ci
      - name: Vérifier les types TypeScript
        run: npx tsc --noEmit
      - name: Compiler l'application (export web)
        run: npx expo export --platform web

  security:
    name: Trivy (${{ matrix.projet }})
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      fail-fast: false
      matrix:
        include:
          - projet: emsi-forum-backend
            exit-code: "1" # bloquant
          - projet: emsi-forum-mobile
            exit-code: "0" # informatif : CVE à corriger
          - projet: emsi-forum-rag
            exit-code: "0" # informatif : CVE à corriger
    steps:
      - uses: actions/checkout@v7
      - name: Scanner dépendances, secrets et configurations
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
        with:
          scan-type: fs
          scan-ref: ${{ matrix.projet }}
          trivy-config: trivy.yaml
          exit-code: ${{ matrix.exit-code }}

  docker:
    name: Docker (build + démarrage + scan)
    needs: backend
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - name: Construire l'image du backend
        run: |
          cp .env.example .env
          docker compose build backend
      - name: Démarrer PostgreSQL et le backend
        run: docker compose up -d --wait --wait-timeout 180 backend
      - name: Tester l'API démarrée
        run: |
          curl --fail --silent --show-error http://localhost:8000/
          code=$(curl --silent --output /dev/null --write-out '%{http_code}' http://localhost:8000/api/offers/)
          echo "GET /api/offers/ sans jeton : HTTP $code (attendu : 401)"
          test "$code" = "401"
      - name: Afficher les logs en cas d'échec
        if: failure()
        run: docker compose logs
      - name: Scanner l'image avec Trivy (bloquant)
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
        with:
          scan-type: image
          image-ref: emsi-forum-backend:latest
          scanners: vuln
          severity: HIGH,CRITICAL
          ignore-unfixed: true
          exit-code: "1"
      - name: Exporter l'image validée
        if: github.event_name == 'push'
        run: docker save emsi-forum-backend:latest | gzip > backend-image.tar.gz
      - name: Transmettre l'image au job de publication
        if: github.event_name == 'push'
        uses: actions/upload-artifact@v7
        with:
          name: backend-image
          path: backend-image.tar.gz
          retention-days: 1

  publish:
    name: Publication sur GHCR
    needs: [backend, rag, mobile, security, docker]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
      packages: write
    env:
      IMAGE: ghcr.io/${{ github.repository }}-backend
    steps:
      - name: Récupérer l'image validée
        uses: actions/download-artifact@v8
        with:
          name: backend-image
      - name: Se connecter à GHCR
        uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Publier l'image
        run: |
          docker load --input backend-image.tar.gz
          for tag in latest "sha-${GITHUB_SHA::7}"; do
            docker tag emsi-forum-backend:latest "$IMAGE:$tag"
            docker push "$IMAGE:$tag"
          done
          echo "Image publiée : \`$IMAGE:sha-${GITHUB_SHA::7}\`" >> "$GITHUB_STEP_SUMMARY"
```

Puis envoyer la branche et ouvrir la Pull Request :

```bash
git add .github/workflows/ci-cd.yml emsi-forum-mobile CI_CD_GITHUB_ACTIONS.md
git commit -m "ci: EMSI-12 add GitHub Actions CI/CD pipeline"
git push -u origin chore/EMSI-12-github-actions
gh pr create --base main --title "EMSI-12: pipeline CI/CD GitHub Actions" --body "Ajoute le pipeline CI/CD et corrige le typage mobile."
```

**Aucun secret n'est à créer.** Les tests utilisent une base SQLite temporaire, le test Docker utilise les valeurs factices de `.env.example`, et la publication utilise le `GITHUB_TOKEN` fourni par GitHub.

### Choix techniques

| Choix | Raison |
| :--- | :--- |
| `uv sync --frozen` et `npm ci` | installer exactement les versions verrouillées |
| Démarrage réel avec Docker Compose | vérifier l'API avec PostgreSQL, alors que les tests unitaires utilisent SQLite |
| Publier l'image testée, sans la reconstruire | garantir que l'image livrée est bien celle qui a été contrôlée |
| Droits en lecture seule, sauf pour la publication | limiter l'impact d'une action compromise |
| Action Trivy fixée par SHA | empêcher qu'une version soit remplacée à notre insu |
| Tag `sha-xxxxxxx` en plus de `latest` | retrouver le commit d'une image et revenir en arrière |

## 5. Rendre la CI obligatoire

Sans cette étape, une PR peut être fusionnée même si la CI échoue. Elle demande les droits d'administration, donc **le propriétaire du dépôt (`achraal`)** doit la faire, après une première exécution du pipeline :

1. Ouvrir **Settings > Rules > Rulesets > New branch ruleset**.
2. Cibler la branche par défaut et passer le statut à **Active**.
3. Cocher **Require a pull request before merging**, avec 1 approbation.
4. Cocher **Require status checks to pass** et ajouter :
   - `Backend (lint + tests)`
   - `RAG (lint + syntaxe)`
   - `Mobile (types + build web)`
   - `Trivy (emsi-forum-backend)`
   - `Docker (build + démarrage + scan)`

Ne pas ajouter `Publication sur GHCR`, qui ne s'exécute pas sur les PR.

## 6. Validation

### Démonstration

1. **La CI bloque une erreur.** Sur une branche de test, remplacer un code HTTP attendu dans `emsi-forum-backend/tests/test_auth.py`, puis ouvrir une PR. Le job Backend devient rouge et la fusion est bloquée.
2. **La CI accepte la correction.** Annuler la modification et pousser. Les jobs repassent au vert.
3. **La CD livre l'image.** Fusionner la PR EMSI-12. Le job de publication s'exécute et l'image apparaît dans les *Packages* du compte `achraal`.
4. **L'image est utilisable.** La récupérer :

```bash
docker pull ghcr.io/achraal/emsi-forum-backend:latest
```

Si l'accès est refusé, le propriétaire doit rendre le package public dans **Package settings > Change visibility**.

### Critères d'acceptation

| Critère | Preuve à joindre | Validé |
| :--- | :--- | :---: |
| Le workflow se lance sur chaque PR *(EMSI-12)* | capture de l'onglet Actions | ☐ |
| Le pipeline échoue si les types, le lint ou les tests échouent *(EMSI-12)* | capture de la PR de démonstration en rouge | ☐ |
| La CI est requise pour fusionner *(EMSI-12)* | capture du ruleset ou du bouton de fusion bloqué | ☐ |
| Les tests passent avec au moins 80 % de couverture | log du job Backend | ☐ |
| L'API démarre avec PostgreSQL | log du job Docker | ☐ |
| Le backend n'a pas de CVE HIGH/CRITICAL corrigeable | logs Trivy | ☐ |
| L'image est publiée après la fusion | capture du package GHCR | ☐ |

### Vérifications déjà faites en local (30/12/2026)

Elles ont été faites sous Windows, à partir d'un clone propre du dépôt. **Le pipeline n'a pas encore été exécuté sur GitHub.**

| Vérification | Résultat |
| :--- | :--- |
| Syntaxe du workflow (`actionlint`) | aucune erreur |
| Tests backend | 52 réussis, couverture de 93 % |
| Ruff (règles du pipeline), backend et RAG | aucune erreur |
| Syntaxe et `uv.lock` du RAG | valides |
| `tsc` et export web, après la correction du § 3 | réussis |
| Démarrage backend + PostgreSQL | API accessible, route protégée : HTTP 401 |
| Trivy, dépôt backend et image backend | 0 faille HIGH/CRITICAL corrigeable |
| Publication sur GHCR | non testable en local |

## 7. Limites connues

- **CVE mobile et RAG.** Trivy signale 16 failles HIGH dans le mobile (`axios`, `domutils`, `node-forge`) et 130 dans le RAG, dont 9 CRITICAL. Le « 0 vulnérabilité » du README n'est donc plus à jour pour le mobile. Ces scans sont informatifs pour ne pas bloquer toute l'équipe. Après correction, passer leur `exit-code` à `"1"`.
- **RAG.** Il n'a pas de tests unitaires. Son image n'est pas construite en CI, car elle embarque PyTorch et CLIP, et son évaluation demande Ollama.
- **Lint.** Ruff ne bloque que les erreurs graves (syntaxe, noms non définis). Le mobile n'a pas de configuration ESLint, donc `expo lint`, prévu dans EMSI-12, n'est pas lancé.
- **SonarQube.** L'analyse reste manuelle (voir le README) : le serveur tourne en local et GitHub ne peut pas l'atteindre. L'automatiser demande SonarQube Cloud ou un serveur accessible en ligne.
- **Déploiement.** La mise en production reste manuelle, faute de serveur cible.
