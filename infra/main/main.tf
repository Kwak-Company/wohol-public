terraform {
  required_version = ">= 1.10"

  backend "s3" {
    bucket       = "wohol-terraform-state"
    key          = "main/terraform.tfstate"
    region       = "ap-northeast-2"
    encrypt      = true
    use_lockfile = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project   = "wohol"
      ManagedBy = "terraform"
      Stack     = "main"
    }
  }
}

data "aws_caller_identity" "current" {}

# 이후 생성되는 모든 EBS 볼륨을 기본 암호화한다(ADR-006).
resource "aws_ebs_encryption_by_default" "this" {
  enabled = true
}
