output "api_alb_dns" {
  value = aws_lb.api.dns_name
}

output "cloudfront_media_domain" {
  value = aws_cloudfront_distribution.media_cdn.domain_name
}

output "ecr_repository_url" {
  value = aws_ecr_repository.api.repository_url
}

output "redis_endpoint" {
  value = aws_elasticache_cluster.redis.cache_nodes[0].address
}
