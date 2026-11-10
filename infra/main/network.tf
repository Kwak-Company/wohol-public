resource "aws_vpc" "main" {
  cidr_block           = "10.20.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "wohol"
  }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "wohol"
  }
}

# 단일 EC2가 직접 인터넷에서 80/443을 받으므로 퍼블릭 서브넷을 쓴다. NAT Gateway·ALB는 쓰지 않는다.
resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.20.1.0/24"
  availability_zone       = var.availability_zone
  map_public_ip_on_launch = false

  tags = {
    Name = "wohol-public"
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }

  tags = {
    Name = "wohol-public"
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# 기본 보안 그룹은 모든 규칙을 제거해 실수로 쓰이지 않게 한다.
resource "aws_default_security_group" "default" {
  vpc_id = aws_vpc.main.id
}

# 인바운드는 HTTPS(443)와 HTTPS 전환·인증서 발급용 HTTP(80)만 허용한다. SSH(22)와 DB 포트는 열지 않는다.
resource "aws_security_group" "web" {
  name        = "wohol-web"
  description = "Public HTTP/HTTPS only"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "wohol-web"
  }
}

resource "aws_vpc_security_group_ingress_rule" "https" {
  security_group_id = aws_security_group.web.id
  description       = "HTTPS"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.web.id
  description       = "HTTP redirect and ACME challenge"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
  cidr_ipv4         = "0.0.0.0/0"
}

# SSM, ECR, S3, OS 업데이트와 Let's Encrypt를 위한 아웃바운드.
resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.web.id
  description       = "Outbound for SSM, ECR, S3, updates and ACME"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}
