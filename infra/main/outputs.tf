output "instance_id" {
  description = "SSM 접속과 Run Command 대상 인스턴스 ID"
  value       = aws_instance.app.id
}

output "public_ip" {
  description = "가비아 DNS의 A 레코드에 넣을 Elastic IP"
  value       = aws_eip.app.public_ip
}

output "ecr_repository_urls" {
  description = "ECR 저장소 URL"
  value       = { for name, repo in aws_ecr_repository.app : name => repo.repository_url }
}

output "backup_bucket" {
  description = "DB 백업 S3 버킷"
  value       = aws_s3_bucket.backups.bucket
}

output "github_deploy_role_arn" {
  description = "GitHub Actions 앱 배포 역할 ARN"
  value       = aws_iam_role.github_deploy.arn
}

output "ssm_parameter_prefix" {
  description = "운영 값을 넣을 SSM Parameter Store 경로"
  value       = var.ssm_parameter_prefix
}
