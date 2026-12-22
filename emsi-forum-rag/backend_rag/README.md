# ⚙️ EMSI RAG Backend — FastAPI & ChromaDB

Ce dossier contient le service backend du système RAG pour l'application **EMSI RAG**.

## 🚀 Composants
- **FastAPI (`src/main.py`)** : API REST avec endpoint `/ask` en streaming SSE et endpoint `/visualize` pour le contenu ChromaDB.
- **Ingestion (`src/ingestion.py`)** : Extraction de texte de PDFs (PyMuPDF), découpage en chunks (RecursiveCharacterTextSplitter) et génération d'embeddings vectoriels vers ChromaDB.
- **Visualiseur 3D (`src/chroma_viz.py`)** : Application Streamlit avec réduction t-SNE et graphiques 3D Plotly.

Pour les instructions d'installation et de configuration, consultez le [README principal à la racine du projet](../README.md).


## 🧪 Suite d'évaluation du RAG (`src/test_suite.py`)

Banc d'essai de bout en bout : envoie les questions de `test_suite_rag_multimodal.json` à l'API `/ask`, mesure la latence, la pertinence de la récupération (rang/MRR) et, en option, fait juger les réponses par le LLM. Le rapport est écrit dans `test_results_report.json`.

**Prérequis** : Qdrant, Ollama (`bge-m3`, `qwen3.5:4b`) et l'API RAG démarrés, collection déjà ingérée (`python -m src.ingestion`).

```bash
cd emsi-forum-rag/backend_rag
# Dans .env (variables obligatoires pour la suite) :
#   RAG_API_URL=http://localhost:8001
#   OLLAMA_BASE_URL=http://localhost:11434
#   TEST_CONCURRENCY=2
#   EVAL_WITH_LLM=0        # 1 = évaluation des réponses par le LLM (plus lent)
uv run python src/test_suite.py
```
