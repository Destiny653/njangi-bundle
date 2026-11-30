# Frontend CI/CD Workflow

This workflow builds and deploys the Deniva Njangi frontend application.

## Workflow: `build-deploy.yml`

### Triggers

- **Push** to `main` or `master` branch
- **Pull Request** to `main` or `master` branch

### Jobs

#### 1. Build and Push

- Builds Docker image from `Dockerfile` in this repository
- Pushes to `ghcr.io/instanvi/instanvi-njangi-frontend`
- Tags: `latest`, branch name, commit SHA
- Only pushes on direct pushes (not PRs)

#### 2. Deploy

- Runs only after successful build on `main`/`master` push
- SSHs into deployment server
- Pulls latest frontend image
- Restarts only the frontend service

## Required GitHub Secrets

Configure in: **Settings → Secrets and variables → Actions**

| Secret            | Description                          | Example                                  |
| ----------------- | ------------------------------------ | ---------------------------------------- |
| `SERVER_HOST`     | Deployment server IP/hostname        | `123.45.67.89`                           |
| `SERVER_USER`     | SSH username                         | `deploy`                                 |
| `SSH_PRIVATE_KEY` | SSH private key for authentication   | `-----BEGIN OPENSSH PRIVATE KEY-----...` |
| `DEPLOY_PATH`     | Path to docker-compose.yml on server | `/opt/instanvi-njangi`                   |
| `GITHUB_TOKEN`    | Auto-provided by GitHub              | N/A                                      |

## Local Testing

```bash
# Build locally
docker build -t deniva-njangi-frontend:local .

# Run locally
docker run -p 3000:3000 deniva-njangi-frontend:local
```

## Notes

- This repository is **separate** from the backend repository
- The deployment step only restarts the `frontend` service in docker-compose
- The backend has its own workflow in its own repository
