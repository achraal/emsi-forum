locals {
  prefix = "${var.environnement}-emsi-forum"
}

# Réseau Docker dédié
resource "docker_network" "emsi_net" {
  name = "${local.prefix}-net"
}

# Volume persistant PostgreSQL
resource "docker_volume" "pgdata" {
  name = "${local.prefix}-pgdata"
}

# Volume persistant pour les uploads (CVs, logos)
resource "docker_volume" "uploads" {
  name = "${local.prefix}-uploads"
}

# Images Docker
resource "docker_image" "postgres" {
  name         = "postgres:16-alpine"
  keep_locally = true
}

resource "docker_image" "backend" {
  name         = var.backend_image
  keep_locally = true
}

# Conteneur PostgreSQL 16
resource "docker_container" "db" {
  name    = "${local.prefix}-db"
  image   = docker_image.postgres.image_id
  restart = "unless-stopped"

  env = [
    "POSTGRES_USER=postgres",
    "POSTGRES_PASSWORD=${var.db_password}",
    "POSTGRES_DB=emsi_forum"
  ]

  volumes {
    volume_name    = docker_volume.pgdata.name
    container_path = "/var/lib/postgresql/data"
  }

  networks_advanced {
    name    = docker_network.emsi_net.name
    aliases = ["db"]
  }
}

# Conteneur Backend FastAPI (image GHCR)
resource "docker_container" "backend" {
  name       = "${local.prefix}-backend"
  image      = docker_image.backend.image_id
  restart    = "unless-stopped"
  depends_on = [docker_container.db]

  env = [
    "DATABASE_URL=postgresql://postgres:${var.db_password}@db:5432/emsi_forum",
    "SECRET_KEY=${var.secret_key}",
    "ALGORITHM=HS256",
    "ACCESS_TOKEN_EXPIRE_MINUTES=1440"
  ]

  ports {
    internal = 8000
    external = var.backend_port
  }

  volumes {
    volume_name    = docker_volume.uploads.name
    container_path = "/app/uploads"
  }

  networks_advanced {
    name = docker_network.emsi_net.name
  }
}

# Volume persistant Qdrant
resource "docker_volume" "qdrant_data" {
  name = "${local.prefix}-qdrant-data"
}

# Images Qdrant et RAG
resource "docker_image" "qdrant" {
  name         = var.qdrant_image
  keep_locally = true
}

resource "docker_image" "rag" {
  name         = var.rag_image
  keep_locally = true
}


# Conteneur Qdrant
resource "docker_container" "qdrant" {
  name    = "${local.prefix}-qdrant"
  image   = docker_image.qdrant.image_id
  restart = "unless-stopped"

  ports {
    internal = 6333
    external = var.qdrant_port
  }

  ports {
    internal = 6334
    external = 6334
  }

  volumes {
    volume_name    = docker_volume.qdrant_data.name
    container_path = "/qdrant/storage"
  }

  networks_advanced {
    name    = docker_network.emsi_net.name
    aliases = ["qdrant"]
  }
}

# Conteneur RAG FastAPI
resource "docker_container" "rag" {
  name       = "${local.prefix}-rag"
  image      = docker_image.rag.image_id
  restart    = "unless-stopped"
  depends_on = [docker_container.qdrant]

  env = [
    "OLLAMA_BASE_URL=${var.ollama_url}",
    "EMBEDDING_MODEL=bge-m3",
    "LLM_MODEL=qwen3.5:4b",
    "CLIP_IMAGE_MODEL=clip-ViT-B-32",
    "CLIP_TEXT_MODEL=clip-ViT-B-32-multilingual-v1",
    "QDRANT_HOST=qdrant",
    "QDRANT_PORT=6333",
    "QDRANT_COLLECTION_NAME=emsi_multimodal_rag",
    "RAG_K_NEIGHBORS=8",
    "API_HOST=0.0.0.0",
    "API_PORT=8001",
    "SECRET_KEY=${var.secret_key}",
    "ALGORITHM=HS256"
  ]



  ports {
    internal = 8001
    external = var.rag_port
  }

  networks_advanced {
    name    = docker_network.emsi_net.name
    aliases = ["rag"]
  }

  host {
    host = "host.docker.internal"
    ip   = "host-gateway"
  }
}
