output "service_url" {
  description = "Public HTTPS URL for the deployed EmoCast service."
  value       = google_cloud_run_v2_service.emocast.uri
}

output "health_check_url" {
  description = "Uptime-check endpoint."
  value       = "${google_cloud_run_v2_service.emocast.uri}/healthz"
}
