output "state_bucket" {
  description = "Terraform 상태 버킷 이름"
  value       = aws_s3_bucket.state.bucket
}

output "github_oidc_provider_arn" {
  description = "GitHub Actions OIDC 공급자 ARN"
  value       = aws_iam_openid_connect_provider.github.arn
}
