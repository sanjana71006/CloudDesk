variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "ap-northeast-1" # Tokyo Region (HENNGE Core)
}

variable "environment" {
  description = "Deployment environment (e.g. dev, staging, prod)"
  type        = string
  default     = "prod"
}

variable "app_name" {
  description = "Application name prefix"
  type        = string
  default     = "clouddesk"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones for multi-AZ redundancy"
  type        = list(string)
  default     = ["ap-northeast-1a", "ap-northeast-1c"]
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "clouddesk_db"
}

variable "db_username" {
  description = "PostgreSQL master username"
  type        = string
  default     = "clouddesk_admin"
}

variable "db_password" {
  description = "PostgreSQL master password"
  type        = string
  sensitive   = true
  default     = "ChangeMeInProduction2026!"
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t4g.micro"
}

variable "backend_image" {
  description = "ECR or Docker container image for FastAPI backend"
  type        = string
  default     = "public.ecr.aws/clouddesk/backend:latest"
}

variable "frontend_image" {
  description = "ECR or Docker container image for React frontend"
  type        = string
  default     = "public.ecr.aws/clouddesk/frontend:latest"
}

variable "jwt_secret_key" {
  description = "Secret key for JWT token signing"
  type        = string
  sensitive   = true
  default     = "production_super_secret_jwt_key_hennge_cloud_2026"
}
