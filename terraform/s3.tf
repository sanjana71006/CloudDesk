resource "random_string" "s3_suffix" {
  length  = 8
  special = false
  upper   = false
}

# S3 Bucket for CloudDesk Document Vault
resource "aws_s3_bucket" "documents" {
  bucket        = "${local.name_prefix}-documents-${random_string.s3_suffix.result}"
  force_destroy = false

  tags = {
    Name        = "${local.name_prefix}-documents"
    Purpose     = "Encrypted Document Storage"
    Sensitivity = "Confidential"
  }
}

# Block all public access by default (Zero-Trust)
resource "aws_s3_bucket_public_access_block" "documents_block" {
  bucket = aws_s3_bucket.documents.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Default Server-Side Encryption (AES256 / AWS-KMS)
resource "aws_s3_bucket_server_side_encryption_configuration" "documents_encryption" {
  bucket = aws_s3_bucket.documents.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Bucket Versioning for document revision history & disaster recovery
resource "aws_s3_bucket_versioning" "documents_versioning" {
  bucket = aws_s3_bucket.documents.id

  versioning_configuration {
    status = "Enabled"
  }
}

# CORS Configuration for direct browser presigned downloads
resource "aws_s3_bucket_cors_configuration" "documents_cors" {
  bucket = aws_s3_bucket.documents.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "HEAD"]
    allowed_origins = ["https://*"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}
