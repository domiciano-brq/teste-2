# infra/

This directory contains infrastructure-as-code and environment configuration for ContractIQ.

## Purpose

All Terraform configurations, Docker Compose overrides, and cloud infrastructure definitions live here, keeping infrastructure concerns separate from application code.

## Structure (planned)

```
infra/
  terraform/               # Terraform modules for AWS infrastructure
    modules/
      vpc/
      rds/
      elasticache/
      ecs/
    environments/
      staging/
      production/
  docker-compose.override.yml   # Local dev overrides (bind mounts, debug ports)
```

## Local Development

A `docker-compose.override.yml` placeholder is provided for local development overrides (e.g., enabling hot-reload bind mounts or exposing extra debug ports). Docker Compose automatically merges this file with the root `docker-compose.yml`.

## Terraform (Production)

The Terraform configurations target AWS and provision:
- **VPC** — isolated network with public/private subnets
- **RDS (PostgreSQL 15)** — managed database with automated backups
- **ElastiCache (Redis 7)** — managed Redis cluster
- **ECS (Fargate)** — containerized backend and frontend services

See `terraform/environments/` for environment-specific variable files.

## Prerequisites for Terraform

- Terraform >= 1.5
- AWS CLI configured with appropriate credentials
- An S3 bucket for remote state (see `terraform/environments/*/backend.tf`)
