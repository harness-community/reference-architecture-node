# Deployment Guide

This guide covers deployment strategies for the Reference Architecture Node.js application across different environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Local Development](#local-development)
- [Docker Deployment](#docker-deployment)
- [Kubernetes Deployment](#kubernetes-deployment)
- [Cloud Platform Deployment](#cloud-platform-deployment)
- [Harness CI/CD](#harness-cicd)
- [Environment Configuration](#environment-configuration)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Tools

- **Node.js 22+** - Runtime environment
- **npm 10+** - Package manager
- **Docker** - Container runtime (for containerized deployments)
- **kubectl** - Kubernetes CLI (for K8s deployments)
- **Harness CLI** (optional) - For Harness operations

### Optional Tools

- **minikube** or **kind** - Local Kubernetes cluster
- **Helm** - Kubernetes package manager (for advanced deployments)
- **kubectx** - Context switching for kubectl

## Local Development

### 1. Setup

```bash
# Clone repository
git clone <repository-url>
cd reference-architecture-node

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env as needed
nano .env
```

### 2. Run Application

```bash
# Development mode (with hot reload)
npm run dev

# Production build
npm run build
npm start
```

### 3. Verify

```bash
# Health check
curl http://localhost:3000/health/live

# API test
curl http://localhost:3000/api/v1/items

# Expected response:
# {"data":[...],"count":3}
```

### 4. Run Tests

```bash
# All tests with coverage
npm test

# Watch mode
npm run test:watch

# Integration tests only
npm run test:integration
```

## Docker Deployment

### 1. Build Image

```bash
# Build with tag
docker build -t reference-api:1.0.0 .

# Or use npm script
npm run docker:build
```

### 2. Verify Image

```bash
# Check image size (should be ~150-200MB)
docker images reference-api:1.0.0

# Inspect image
docker inspect reference-api:1.0.0
```

### 3. Run Container

```bash
# Basic run
docker run -p 3000:3000 reference-api:1.0.0

# With environment variables
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e LOG_LEVEL=debug \
  reference-api:1.0.0

# With custom port
docker run -p 8080:3000 \
  -e PORT=3000 \
  reference-api:1.0.0

# Detached mode
docker run -d -p 3000:3000 --name api reference-api:1.0.0
```

### 4. Test Container

```bash
# Health check
curl http://localhost:3000/health/ready

# View logs
docker logs api

# Follow logs
docker logs -f api

# Check container health
docker inspect --format='{{.State.Health.Status}}' api
```

### 5. Stop and Remove

```bash
# Stop container
docker stop api

# Remove container
docker rm api

# Remove image
docker rmi reference-api:1.0.0
```

### 6. Docker Compose (Optional)

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - LOG_LEVEL=info
    healthcheck:
      test: ["CMD", "wget", "-q", "-O-", "http://localhost:3000/health/live"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 5s
```

Run with:

```bash
docker-compose up -d
docker-compose logs -f
docker-compose down
```

## Kubernetes Deployment

### Local Kubernetes (minikube)

#### 1. Start minikube

```bash
# Start cluster
minikube start

# Verify
kubectl cluster-info
```

#### 2. Build Image Locally

```bash
# Use minikube's Docker daemon
eval $(minikube docker-env)

# Build image
docker build -t reference-api:1.0.0 .
```

#### 3. Update Manifests

Edit `k8s/deployment.yaml`:

```yaml
# Replace this line:
image: <+artifact.image>

# With:
image: reference-api:1.0.0
imagePullPolicy: Never  # Use local image
```

#### 4. Deploy

```bash
# Apply all manifests
kubectl apply -f k8s/

# Or use npm script
npm run k8s:apply
```

#### 5. Verify Deployment

```bash
# Check deployment status
kubectl rollout status deployment/reference-api

# List pods
kubectl get pods -l app=reference-api

# Describe pod
kubectl describe pod <pod-name>

# Check logs
kubectl logs -l app=reference-api --tail=50 -f
```

#### 6. Access Application

```bash
# Port forward
kubectl port-forward service/reference-api-service 3000:80

# Test in another terminal
curl http://localhost:3000/health/live

# Or use minikube service
minikube service reference-api-service
```

#### 7. Cleanup

```bash
# Delete resources
kubectl delete -f k8s/

# Or use npm script
npm run k8s:delete

# Stop minikube
minikube stop
```

### Cloud Kubernetes (EKS, GKE, AKS)

#### Prerequisites

- Container registry (ECR, GCR, ACR)
- Kubernetes cluster
- kubectl configured with cluster credentials

#### 1. Build and Push Image

```bash
# Login to registry
# For AWS ECR:
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com

# For GCP GCR:
gcloud auth configure-docker

# For Azure ACR:
az acr login --name <registry-name>

# Tag image
docker tag reference-api:1.0.0 \
  <registry-url>/reference-api:1.0.0

# Push image
docker push <registry-url>/reference-api:1.0.0
```

#### 2. Update Kubernetes Manifests

Edit `k8s/deployment.yaml`:

```yaml
image: <registry-url>/reference-api:1.0.0
imagePullPolicy: Always
```

Add image pull secret if using private registry:

```yaml
spec:
  imagePullSecrets:
    - name: regcred
```

Create secret:

```bash
kubectl create secret docker-registry regcred \
  --docker-server=<registry-url> \
  --docker-username=<username> \
  --docker-password=<password> \
  --docker-email=<email>
```

#### 3. Deploy

```bash
# Create namespace
kubectl create namespace production

# Apply manifests
kubectl apply -f k8s/ -n production

# Verify
kubectl get all -n production
```

#### 4. Setup Ingress

Update `k8s/ingress.yaml`:

```yaml
spec:
  rules:
    - host: api.yourdomain.com
```

Install nginx ingress controller:

```bash
# For most cloud providers
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.1/deploy/static/provider/cloud/deploy.yaml
```

Apply ingress:

```bash
kubectl apply -f k8s/ingress.yaml -n production
```

#### 5. Setup TLS

Install cert-manager:

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

Create ClusterIssuer:

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: your-email@example.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - http01:
          ingress:
            class: nginx
```

Apply:

```bash
kubectl apply -f clusterissuer.yaml
```

The ingress will automatically provision TLS certificates.

## Cloud Platform Deployment

### AWS Elastic Beanstalk

#### 1. Create Dockerrun.aws.json

```json
{
  "AWSEBDockerrunVersion": "1",
  "Image": {
    "Name": "<ecr-url>/reference-api:1.0.0"
  },
  "Ports": [
    {
      "ContainerPort": 3000
    }
  ]
}
```

#### 2. Deploy

```bash
# Initialize EB
eb init -p docker reference-api

# Create environment
eb create production --instance-type t3.medium

# Deploy
eb deploy

# Check status
eb status

# View logs
eb logs
```

### Google Cloud Run

```bash
# Build and push
gcloud builds submit --tag gcr.io/<project-id>/reference-api:1.0.0

# Deploy
gcloud run deploy reference-api \
  --image gcr.io/<project-id>/reference-api:1.0.0 \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000

# Get URL
gcloud run services describe reference-api \
  --platform managed \
  --region us-central1 \
  --format 'value(status.url)'
```

### Azure Container Instances

```bash
# Create resource group
az group create --name reference-api-rg --location eastus

# Create container
az container create \
  --resource-group reference-api-rg \
  --name reference-api \
  --image <acr-name>.azurecr.io/reference-api:1.0.0 \
  --dns-name-label reference-api-demo \
  --ports 3000 \
  --cpu 1 \
  --memory 0.5

# Get FQDN
az container show \
  --resource-group reference-api-rg \
  --name reference-api \
  --query ipAddress.fqdn
```

## Harness CI/CD

See [.harness/README.md](../.harness/README.md) for detailed Harness setup.

### Quick Start

#### 1. Setup Connectors

- GitHub connector for source code
- Docker registry connector
- Kubernetes cluster connector

#### 2. Import Pipelines

```bash
# Using Harness CLI
harness pipeline create \
  --org default \
  --project reference_architecture \
  --file .harness/pipelines/build.yaml

harness pipeline create \
  --org default \
  --project reference_architecture \
  --file .harness/pipelines/deploy.yaml
```

#### 3. Trigger Build

```bash
# Manual trigger
harness pipeline execute \
  --org default \
  --project reference_architecture \
  --pipeline build_reference_api

# Or push to main branch (webhook trigger)
git push origin main
```

#### 4. Deploy

```bash
# Deploy to development
harness pipeline execute \
  --org default \
  --project reference_architecture \
  --pipeline deploy_reference_api \
  --input '{"environment":"development","image":"myorg/reference-api:123"}'
```

## Environment Configuration

### Development

```bash
NODE_ENV=development
LOG_LEVEL=debug
CORS_ORIGIN=*
PORT=3000
```

### Staging

```bash
NODE_ENV=staging
LOG_LEVEL=info
CORS_ORIGIN=https://staging.example.com
PORT=3000
```

### Production

```bash
NODE_ENV=production
LOG_LEVEL=warn
CORS_ORIGIN=https://api.example.com
PORT=3000
```

### Kubernetes ConfigMap

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: reference-api-config-prod
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  CORS_ORIGIN: "https://api.example.com"
```

Apply environment-specific config:

```bash
kubectl apply -f k8s/configmap-prod.yaml -n production
```

Update deployment to use it:

```yaml
envFrom:
  - configMapRef:
      name: reference-api-config-prod
```

## Monitoring

### Health Checks

```bash
# Liveness
curl http://localhost:3000/health/live

# Readiness
curl http://localhost:3000/health/ready

# Startup
curl http://localhost:3000/health/startup
```

### Kubernetes Health

```bash
# Pod health
kubectl get pods -l app=reference-api

# Events
kubectl get events --sort-by=.metadata.creationTimestamp

# Describe pod
kubectl describe pod <pod-name>
```

### Logs

```bash
# Docker logs
docker logs <container-id>

# Kubernetes logs
kubectl logs -l app=reference-api --tail=100 -f

# Previous pod logs (after crash)
kubectl logs <pod-name> --previous
```

## Scaling

### Docker Swarm

```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.yml api

# Scale service
docker service scale api_api=5
```

### Kubernetes

```bash
# Manual scaling
kubectl scale deployment/reference-api --replicas=5

# Horizontal Pod Autoscaler
kubectl autoscale deployment/reference-api \
  --cpu-percent=70 \
  --min=3 \
  --max=10

# Check HPA
kubectl get hpa
```

### Vertical Scaling

Update resource limits in `k8s/deployment.yaml`:

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "200m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker logs <container-id>

# Common issues:
# - Port already in use: Change PORT env var
# - Missing dependencies: Rebuild image
# - Permission errors: Check file ownership
```

### Pod CrashLoopBackOff

```bash
# Check pod status
kubectl describe pod <pod-name>

# Check logs
kubectl logs <pod-name>

# Check previous logs
kubectl logs <pod-name> --previous

# Common issues:
# - Image pull errors: Check image name and credentials
# - Health check failures: Verify probe configuration
# - Resource limits: Increase memory/CPU limits
```

### Health Checks Failing

```bash
# Test health endpoint directly
kubectl exec <pod-name> -- wget -q -O- http://localhost:3000/health/ready

# Check probe configuration
kubectl get pod <pod-name> -o yaml | grep -A 10 probe

# Common issues:
# - Incorrect port: Verify containerPort matches PORT env var
# - Slow startup: Increase initialDelaySeconds
# - Timeout too short: Increase timeoutSeconds
```

### High Memory Usage

```bash
# Check memory usage
kubectl top pods

# Check Node.js memory
kubectl exec <pod-name> -- node -e "console.log(process.memoryUsage())"

# Solutions:
# - Increase memory limits
# - Check for memory leaks
# - Enable garbage collection logging
```

### Connection Refused

```bash
# Check service
kubectl get svc reference-api-service

# Check endpoints
kubectl get endpoints reference-api-service

# Test from within cluster
kubectl run -it --rm debug --image=alpine --restart=Never -- sh
wget -q -O- http://reference-api-service/health/live

# Common issues:
# - Service selector mismatch
# - Pod not ready
# - Network policy blocking traffic
```

### Image Pull Errors

```bash
# Check image name
kubectl describe pod <pod-name> | grep Image

# Verify image exists
docker pull <image-name>

# Check image pull secret
kubectl get secret regcred

# Solutions:
# - Fix image name in deployment
# - Create/update image pull secret
# - Make image public (if appropriate)
```

## Rollback

### Docker

```bash
# Run previous version
docker run -p 3000:3000 reference-api:1.0.0
```

### Kubernetes

```bash
# View rollout history
kubectl rollout history deployment/reference-api

# Rollback to previous version
kubectl rollout undo deployment/reference-api

# Rollback to specific revision
kubectl rollout undo deployment/reference-api --to-revision=2

# Check rollout status
kubectl rollout status deployment/reference-api
```

### Harness

- Navigate to deployment in Harness UI
- Click "Rollback" button
- Confirm rollback
- Monitor rollback progress

## Blue/Green Deployment

Create two identical deployments:

```yaml
# blue-deployment.yaml
metadata:
  name: reference-api-blue
  labels:
    app: reference-api
    version: blue

# green-deployment.yaml
metadata:
  name: reference-api-green
  labels:
    app: reference-api
    version: green
```

Switch traffic by updating service selector:

```bash
# Deploy green
kubectl apply -f green-deployment.yaml

# Verify green is healthy
kubectl get pods -l version=green

# Switch service to green
kubectl patch service reference-api-service \
  -p '{"spec":{"selector":{"version":"green"}}}'

# Delete blue (when confident)
kubectl delete deployment reference-api-blue
```

## Canary Deployment

Using Harness or manual with multiple services:

```yaml
# 90% traffic to stable
apiVersion: v1
kind: Service
metadata:
  name: reference-api-stable
spec:
  selector:
    app: reference-api
    version: stable

# 10% traffic to canary
apiVersion: v1
kind: Service
metadata:
  name: reference-api-canary
spec:
  selector:
    app: reference-api
    version: canary
```

Configure ingress to split traffic:

```yaml
nginx.ingress.kubernetes.io/canary: "true"
nginx.ingress.kubernetes.io/canary-weight: "10"
```

## Backup and Recovery

### Backup (if using persistent storage)

```bash
# Backup persistent volume
kubectl get pv
kubectl get pvc

# Create volume snapshot
kubectl apply -f volume-snapshot.yaml
```

### Disaster Recovery

1. Rebuild from source code (Git repository)
2. Redeploy using CI/CD pipeline
3. Verify health checks
4. Restore data (if applicable)

## Security Best Practices

1. **Use specific image tags** (not `latest`)
2. **Scan images for vulnerabilities** (`trivy image`)
3. **Use secrets for sensitive data** (not environment variables)
4. **Enable RBAC** in Kubernetes
5. **Use network policies** to restrict traffic
6. **Run as non-root user** (already configured)
7. **Keep dependencies updated** (`npm audit`)
8. **Enable Pod Security Standards**

## Performance Optimization

1. **Use readiness probes** to prevent traffic during startup
2. **Set appropriate resource limits**
3. **Enable horizontal pod autoscaling**
4. **Use persistent connections** where possible
5. **Add caching layer** (Redis) for frequently accessed data
6. **Use connection pooling** when adding database

## Conclusion

This deployment guide covers multiple deployment strategies from local development to production Kubernetes with Harness CI/CD. Choose the approach that best fits your infrastructure and requirements.

For production deployments, we recommend:

- Kubernetes for orchestration
- Harness for CI/CD automation
- Multiple environments (dev/staging/prod)
- Automated health checks and rollbacks
- Monitoring and alerting
