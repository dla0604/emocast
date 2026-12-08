variable "project_id" {
  description = "Google Cloud project that hosts the EmoCast Cloud Run service."
  type        = string
}

variable "region" {
  description = "Google Cloud region for the service and Artifact Registry."
  type        = string
  default     = "asia-northeast3"
}

variable "image" {
  description = "Immutable Artifact Registry image URI to deploy."
  type        = string
}

variable "service_name" {
  description = "Cloud Run service name."
  type        = string
  default     = "emocast"
}

variable "notification_channel_ids" {
  description = "Optional Cloud Monitoring notification channel resource IDs."
  type        = list(string)
  default     = []
}
