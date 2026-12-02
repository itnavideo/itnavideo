# Fast non-blocking Cloud Run deploy (returns in seconds while Cloud Build finishes in background)
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
gcloud builds submit --config cloudbuild.yaml . --async
