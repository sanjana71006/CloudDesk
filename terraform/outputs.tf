output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "alb_dns_name" {
  description = "Public DNS address of the Application Load Balancer"
  value       = aws_lb.main.dns_name
}

output "s3_document_vault_bucket" {
  description = "Name of the S3 Bucket for Document Storage"
  value       = aws_s3_bucket.documents.id
}

output "rds_endpoint" {
  description = "Connection endpoint for RDS PostgreSQL"
  value       = aws_db_instance.postgres.endpoint
}

output "ecs_cluster_name" {
  description = "Name of the ECS Cluster"
  value       = aws_ecs_cluster.main.name
}
