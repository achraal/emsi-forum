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
