# Cloud Run deployment

## Pipeline

The `Deploy to Google Cloud Run` workflow runs on relevant pushes to `main` or by manual dispatch. It authenticates to Google Cloud with GitHub Actions OIDC (Workload Identity Federation), enables the required APIs, builds and pushes an immutable `${REGION}-docker.pkg.dev/${PROJECT_ID}/emocast/emocast:${GITHUB_SHA}` image, and applies the Cloud Run and Cloud Monitoring resources in this directory.

Terraform configures HTTP startup and liveness probes against `/healthz`, a public Cloud Run URL, a regional uptime check, and an alert policy for two minutes of failed health checks. The workflow also polls the live endpoint and puts the service URL in the run summary. No long-lived Google service-account key is stored in GitHub.

GitHub Pages remains the production frontend. Netlify's Git integration supplies PR Deploy Previews from `netlify.toml`; it runs independently from the GCP container deployment. GHCR remains the general-purpose image registry, while Artifact Registry is the Cloud Run deployment source.

## One-time GCP setup

1. Create a Google Cloud project with billing enabled. The deploy identity needs permission to enable `artifactregistry.googleapis.com`, `run.googleapis.com`, `monitoring.googleapis.com`, and `storage.googleapis.com`, create Artifact Registry repositories, deploy Cloud Run services and IAM bindings, and manage Monitoring checks and policies.
2. Create a Workload Identity Federation pool and GitHub OIDC provider. Map `google.subject=assertion.sub` and `attribute.repository=assertion.repository`; restrict the provider condition to `assertion.repository == 'dla0604/emocast' && assertion.ref == 'refs/heads/main' && (assertion.event_name == 'push' || assertion.event_name == 'workflow_dispatch')`. Grant the provider's `principalSet` for `attribute.repository/dla0604/emocast` `roles/iam.workloadIdentityUser` on the deploy service account.
3. Grant the deploy service account `roles/serviceusage.serviceUsageAdmin`, `roles/artifactregistry.admin`, `roles/run.admin`, `roles/iam.serviceAccountUser`, and `roles/monitoring.editor` in the project. Apply your organization's least-privilege policy where narrower custom roles are available.
4. Create a dedicated, private GCS bucket for Terraform state in the project, enable object versioning, and grant the deploy service account `roles/storage.objectAdmin` on that bucket only. Keep the bucket separate from the public application and Artifact Registry.
5. In GitHub repository **Settings > Secrets and variables > Actions > Variables**, set:

   | Variable | Value |
   | --- | --- |
   | `GCP_PROJECT_ID` | Google Cloud project ID |
   | `GCP_WORKLOAD_IDENTITY_PROVIDER` | Full provider resource name, `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER` |
   | `GCP_SERVICE_ACCOUNT` | Deploy service-account email |
   | `GCP_TF_STATE_BUCKET` | Private GCS bucket name for persistent Terraform state |
   | `GCP_REGION` | Optional; defaults to `asia-northeast3` |
   | `GCP_NOTIFICATION_CHANNEL_IDS` | Optional JSON list of Monitoring notification-channel resource names; defaults to `[]` |

6. In **Settings > Environments**, create `production` and require reviewers if deployments need manual approval. The service is public; ensure the project allows the `allUsers` Cloud Run invoker binding.
7. To receive alert notifications, create an email, Slack, or other supported channel in Cloud Monitoring and set `GCP_NOTIFICATION_CHANNEL_IDS`, for example `["projects/my-project/notificationChannels/123456789"]`.

The workflow fails early when its required GitHub variables are missing. The first run creates the Artifact Registry repository and the Terraform-managed Cloud Run service, uptime check, and alert policy. Terraform state is retained in the private GCS bucket across workflow runs. The GCP project must have billing enabled and permit the listed service APIs and IAM operations.

## Netlify PR preview setup

Create a Netlify site from this GitHub repository and enable Deploy Previews for pull requests. Netlify reads `netlify.toml`, builds with Node.js 22, and publishes `dist/`; enable its GitHub PR comments to share the preview URL. To keep GitHub Pages as the only production frontend, configure a dedicated unused production branch for this preview-only Netlify site and disable branch deploys. No Netlify access token is exposed to Actions or PR build scripts.
