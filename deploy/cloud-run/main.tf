resource "google_cloud_run_v2_service" "emocast" {
  name                = var.service_name
  location            = var.region
  deletion_protection = true
  ingress             = "INGRESS_TRAFFIC_ALL"

  template {
    containers {
      image = var.image

      ports {
        container_port = 80
      }

      startup_probe {
        initial_delay_seconds = 0
        timeout_seconds       = 2
        period_seconds        = 10
        failure_threshold     = 3

        http_get {
          path = "/healthz"
          port = 80
        }
      }

      liveness_probe {
        initial_delay_seconds = 0
        timeout_seconds       = 2
        period_seconds        = 30
        failure_threshold     = 3

        http_get {
          path = "/healthz"
          port = 80
        }
      }
    }
  }
}

resource "google_cloud_run_v2_service_iam_member" "public" {
  project  = var.project_id
  location = google_cloud_run_v2_service.emocast.location
  name     = google_cloud_run_v2_service.emocast.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_monitoring_uptime_check_config" "emocast" {
  display_name = "EmoCast Cloud Run health"
  project      = var.project_id
  timeout      = "10s"
  period       = "60s"

  selected_regions = ["ASIA_PACIFIC"]

  http_check {
    path         = "/healthz"
    port         = 443
    use_ssl      = true
    validate_ssl = true
  }

  monitored_resource {
    type = "uptime_url"
    labels = {
      project_id = var.project_id
      host       = trimsuffix(
        trimprefix(google_cloud_run_v2_service.emocast.uri, "https://"),
        "/",
      )
    }
  }

  depends_on = [google_cloud_run_v2_service_iam_member.public]
}

resource "google_monitoring_alert_policy" "emocast_uptime" {
  display_name          = "EmoCast uptime below threshold"
  project               = var.project_id
  combiner              = "OR"
  notification_channels = var.notification_channel_ids

  conditions {
    display_name = "Health check availability below 100%"

    condition_threshold {
      filter = join(" AND ", [
        "metric.type = \"monitoring.googleapis.com/uptime_check/check_passed\"",
        "resource.type = \"uptime_url\"",
        "resource.labels.host = \"${trimsuffix(trimprefix(google_cloud_run_v2_service.emocast.uri, "https://"), "/")}\"",
      ])
      comparison      = "COMPARISON_LT"
      threshold_value = 1
      duration        = "120s"

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_FRACTION_TRUE"
      }
    }
  }

  documentation {
    content   = "The EmoCast Cloud Run /healthz uptime check has been failing for at least two minutes."
    mime_type = "text/markdown"
  }
}
