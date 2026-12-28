variable "railway_token" {
  description = "Token de API da Railway (nunca commitar o valor real)"
  type        = string
  sensitive   = true
}

variable "environment" {
  description = "Ambiente alvo (ex.: production, staging)"
  type        = string
  default     = "production"
}

variable "backend_image" {
  description = "Imagem Docker do backend no GHCR"
  type        = string
  default     = "ghcr.io/pedroezequiellima/devopsacademy-backend:latest"
}

variable "frontend_image" {
  description = "Imagem Docker do frontend no GHCR"
  type        = string
  default     = "ghcr.io/pedroezequiellima/devopsacademy-frontend:latest"
}