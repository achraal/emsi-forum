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
