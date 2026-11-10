locals {
  ecr_repositories = toset(["web", "api"])
}

# 이미지는 커밋으로 식별하므로 태그를 덮어쓸 수 없게 한다(ADR-006).
resource "aws_ecr_repository" "app" {
  for_each = local.ecr_repositories

  name                 = "wohol/${each.key}"
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }
}

# 롤백에 쓸 최근 이미지만 남기고 오래된 이미지는 정리한다.
resource "aws_ecr_lifecycle_policy" "app" {
  for_each   = aws_ecr_repository.app
  repository = each.value.name

  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the latest 15 images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 15
      }
      action = { type = "expire" }
    }]
  })
}
