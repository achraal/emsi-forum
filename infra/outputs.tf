output "environnement" {
  value = var.environnement
}

output "reseau" {
  value = docker_network.emsi_net.name
}

output "url_api" {
  value = "http://localhost:${var.backend_port}"
}

output "url_docs" {
  value = "http://localhost:${var.backend_port}/docs"
}

output "url_qdrant" {
  value = "http://localhost:${var.qdrant_port}"
}

output "url_rag" {
  value = "http://localhost:${var.rag_port}"
}
