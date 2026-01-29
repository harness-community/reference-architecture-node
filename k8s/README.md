# Kubernetes Deployment Guide

This directory contains Kubernetes manifests for deploying the Reference Architecture Node.js API.

## Prerequisites

- Kubernetes cluster (local or cloud)
- `kubectl` configured to access your cluster
- Docker image pushed to a registry accessible by your cluster

## Files

- `configmap.yaml` - Application configuration
- `deployment.yaml` - Deployment with 3 replicas, health probes, and resource limits
- `service.yaml` - ClusterIP service exposing the API
- `ingress.yaml` - Ingress for external access (requires Ingress controller)

## Quick Start

### 1. Update the Image

Edit `deployment.yaml` and replace `<+artifact.image>` with your actual Docker image:

```yaml
image: your-registry/reference-api:latest
```

### 2. Apply Manifests

```bash
kubectl apply -f k8s/
```

### 3. Verify Deployment

```bash
# Check deployment status
kubectl rollout status deployment/reference-api

# Check pods
kubectl get pods -l app=reference-api

# View logs
kubectl logs -l app=reference-api --tail=50 -f
```

### 4. Test the API

#### Port Forward (Local Testing)

```bash
kubectl port-forward service/reference-api-service 3000:80
curl http://localhost:3000/health/live
curl http://localhost:3000/api/v1/items
```

#### Ingress (Production)

Update `ingress.yaml` with your domain and apply:

```bash
kubectl apply -f k8s/ingress.yaml
curl https://api.example.com/health/live
```

## Environment-Specific Deployments

### Development

```bash
kubectl apply -f k8s/ -n development
```

### Staging

```bash
kubectl apply -f k8s/ -n staging
```

### Production

```bash
kubectl apply -f k8s/ -n production
```

## Scaling

```bash
# Scale to 5 replicas
kubectl scale deployment/reference-api --replicas=5

# Auto-scaling (requires metrics-server)
kubectl autoscale deployment/reference-api --cpu-percent=70 --min=3 --max=10
```

## Health Checks

The deployment includes three types of health probes:

- **Startup Probe**: Ensures the application starts successfully (60 second timeout)
- **Liveness Probe**: Restarts the container if the application becomes unresponsive
- **Readiness Probe**: Prevents traffic to pods that aren't ready to serve requests

## Resource Management

Default resource allocation per pod:

- **Requests**: 128Mi memory, 100m CPU
- **Limits**: 256Mi memory, 200m CPU

Adjust these in `deployment.yaml` based on your workload.

## Rolling Updates

The deployment uses a RollingUpdate strategy:

- `maxSurge: 1` - One extra pod during updates
- `maxUnavailable: 0` - Zero downtime deployments

Update the image:

```bash
kubectl set image deployment/reference-api api=your-registry/reference-api:v2
kubectl rollout status deployment/reference-api
```

Rollback if needed:

```bash
kubectl rollout undo deployment/reference-api
```

## Troubleshooting

### Pods Not Starting

```bash
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

### Service Not Accessible

```bash
kubectl get svc reference-api-service
kubectl describe svc reference-api-service
kubectl get endpoints reference-api-service
```

### Check Events

```bash
kubectl get events --sort-by=.metadata.creationTimestamp
```

## Cleanup

```bash
kubectl delete -f k8s/
```

## Integration with Harness

When using Harness for deployment, the `<+artifact.image>` placeholder in `deployment.yaml` will be automatically replaced with the correct image reference from the build pipeline.

The Harness deploy pipeline will:

1. Apply the manifests with the correct image tag
2. Wait for the rollout to complete
3. Verify health checks are passing
4. Automatically rollback on failure
