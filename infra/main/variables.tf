variable "region" {
  description = "AWS 리전"
  type        = string
  default     = "ap-northeast-2"
}

variable "availability_zone" {
  description = "EC2와 데이터 볼륨을 둘 가용 영역"
  type        = string
  default     = "ap-northeast-2a"
}

variable "instance_type" {
  description = "EC2 인스턴스 타입. 같은 ARM 계열(t4g)에서만 올려야 이미지를 다시 빌드하지 않는다."
  type        = string
  default     = "t4g.small"
}

variable "root_volume_gb" {
  description = "루트 볼륨 크기(GB)"
  type        = number
  default     = 20
}

variable "data_volume_gb" {
  description = "PostgreSQL 데이터 볼륨 크기(GB)"
  type        = number
  default     = 20
}

variable "github_repository" {
  description = "배포 역할을 가정할 수 있는 GitHub 저장소(owner/name)"
  type        = string
  default     = "Kwak-Company/wohol"
}

variable "github_repository_subject" {
  description = "OIDC subject의 저장소 부분. 이 저장소는 불변 식별자(owner@ID/repo@ID) 방식을 쓴다: gh api repos/<owner>/<repo>/actions/oidc/customization/sub 의 sub_claim_prefix 에서 앞의 'repo:'를 뺀 값."
  type        = string
  default     = "Kwak-Company@332937021/wohol@1383496339"
}

variable "deploy_branch" {
  description = "앱 배포 역할을 가정할 수 있는 브랜치"
  type        = string
  default     = "main"
}

variable "ssm_parameter_prefix" {
  description = "운영 비밀·설정 값을 보관할 SSM Parameter Store 경로. 값은 Terraform에 넣지 않는다."
  type        = string
  default     = "/wohol/prod"
}

variable "backup_retention_days" {
  description = "S3 DB 백업 보관 일수(ADR-006)"
  type        = number
  default     = 3
}

variable "compose_version" {
  description = "서버에 설치할 Docker Compose 플러그인 버전"
  type        = string
  default     = "v5.5.1"
}
