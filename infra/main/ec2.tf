data "aws_ssm_parameter" "al2023_arm64" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
}

# PostgreSQL 데이터는 서버 교체와 무관하게 남도록 별도 볼륨에 둔다(ADR-003).
resource "aws_ebs_volume" "data" {
  availability_zone = var.availability_zone
  size              = var.data_volume_gb
  type              = "gp3"
  encrypted         = true

  tags = {
    Name = "wohol-data"
  }

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_instance" "app" {
  ami                    = data.aws_ssm_parameter.al2023_arm64.value
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]
  iam_instance_profile   = aws_iam_instance_profile.ec2.name

  # 지속 부하에서 추가 CPU 크레딧 요금이 나가지 않게 standard 모드로 제한한다.
  credit_specification {
    cpu_credits = "standard"
  }

  # IMDSv2 필수. 홉 제한 1로 Docker 컨테이너가 인스턴스 메타데이터에 접근하지 못하게 한다.
  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    volume_type = "gp3"
    volume_size = var.root_volume_gb
    encrypted   = true
  }

  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    compose_version  = var.compose_version
    data_volume_slug = replace(aws_ebs_volume.data.id, "-", "")
  })

  disable_api_termination = true

  tags = {
    Name = "wohol-app"
  }

  lifecycle {
    # 새 AMI가 나와도 서버를 교체하지 않는다. OS는 dnf로 갱신한다. 부팅 스크립트는 최초 1회만 의미가 있다.
    ignore_changes = [ami, user_data]
  }

  depends_on = [aws_ebs_encryption_by_default.this]
}

resource "aws_volume_attachment" "data" {
  device_name = "/dev/sdf"
  volume_id   = aws_ebs_volume.data.id
  instance_id = aws_instance.app.id

  stop_instance_before_detaching = true
}

resource "aws_eip" "app" {
  domain = "vpc"

  tags = {
    Name = "wohol-app"
  }

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_eip_association" "app" {
  instance_id   = aws_instance.app.id
  allocation_id = aws_eip.app.id
}
