variable "environnement" {
  type        = string
  default     = "dev"
  description = "Nom de l'environnement (ex: dev, prod)"
}

variable "db_password" {
  type        = string
  sensitive   = true
  description = "Mot de passe PostgreSQL"
}

variable "secret_key" {
  type        = string
  sensitive   = true
  description = "Clé secrète JWT partagée"
}

variable "backend_image" {
  type        = string
  default     = "ghcr.io/achraal/emsi-forum-backend:latest"
  description = "Image Docker du backend publiée sur GHCR"
}

variable "backend_port" {
  type        = number
  default     = 8000
  description = "Port hôte exposé pour l'API backend"
}

variable "qdrant_image" {
  type        = string
  default     = "qdrant/qdrant:latest"
  description = "Image Docker de Qdrant"
}

variable "qdrant_port" {
  type        = number
  default     = 6333
  description = "Port HTTP exposé pour Qdrant"
}

variable "rag_image" {
  type        = string
  default     = "ghcr.io/achraal/emsi-forum-rag:latest"
  description = "Image Docker du service RAG publiée sur GHCR"
}

variable "rag_port" {
  type        = number
  default     = 8001
  description = "Port hôte exposé pour l'API RAG"
}

variable "ollama_url" {
  type        = string
  default     = "http://host.docker.internal:11434"
  description = "URL d'Ollama tournant sur la machine hôte"
}
