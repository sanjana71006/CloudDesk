terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5"
    }
  }

  # S3 remote state backend configuration template
  # backend "s3" {
  #   bucket         = "clouddesk-terraform-tfstate"
  #   key            = "environments/prod/terraform.tfstate"
  #   region         = "ap-northeast-1" # Tokyo region (HENNGE primary)
  #   dynamodb_table = "clouddesk-terraform-locks"
  #   encrypt        = true
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "CloudDesk"
      Environment = var.environment
      ManagedBy   = "Terraform"
      Repository  = "https://github.com/clouddesk/clouddesk"
    }
  }
}

locals {
  name_prefix = "${var.app_name}-${var.environment}"
}
