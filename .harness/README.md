# Harness CI/CD Setup

This directory contains Harness pipeline definitions for building and deploying the Reference Architecture Node.js API.

## Pipelines

### 1. Build Pipeline (`build.yaml`)

Builds, tests, and publishes Docker images.

**Stages:**

1. **Code Quality**
   - Install dependencies
   - Run linting, type checking, and tests in parallel
   - Generate test coverage reports

2. **Build and Push**
   - Build Docker image with multi-stage optimization
   - Tag with build ID, commit SHA, and latest
   - Push to Docker registry
   - Publish artifact metadata

**Features:**

- Parallel execution for speed
- NPM dependency caching
- Test result reporting
- Slack notifications on success/failure
- Optimized Docker builds

### 2. Deploy Pipeline (`deploy.yaml`)

Deploys the application to Kubernetes with health verification and approval gates.

**Stages:**

1. **Environment Selection**
   - Validate deployment parameters
   - Check environment configuration

2. **Deploy to Kubernetes**
   - Rolling deployment with zero downtime
   - Health check verification (startup, readiness, liveness)
   - Smoke tests
   - Automatic rollback on failure

3. **Production Approval** (conditional)
   - Requires approval from Production Approvers group
   - Only triggered for production environment
   - Includes deployment history

**Features:**

- GitOps workflow
- Environment-specific configurations
- Automated health verification
- Automatic rollback on failure
- Approval gates for production
- Deployment history and audit trail

## Prerequisites

### 1. Harness Account Setup

- Create a Harness account at https://app.harness.io
- Set up an organization and project (e.g., `reference_architecture`)

### 2. Required Connectors

Configure these connectors in Harness:

#### GitHub Connector

- **Type**: Code Repository
- **Name**: `Github`
- **URL**: Your GitHub repository URL
- **Authentication**: SSH key or Personal Access Token

#### Docker Registry Connector

- **Type**: Docker Registry
- **Name**: `DockerHub`
- **URL**: `https://registry.hub.docker.com/v2/`
- **Authentication**: Username and password or access token

#### Kubernetes Cluster Connector

- **Type**: Kubernetes Cluster
- **Name**: `k8s_cluster`
- **Authentication**: Kubernetes service account or kubeconfig

### 3. Required Secrets

Create these secrets in Harness:

- `slack_webhook` - Slack webhook URL for notifications
- Docker registry credentials (if using private registry)

### 4. Environments

Create environments in Harness:

- `development` - Dev environment
- `staging` - Staging environment
- `production` - Production environment (requires approval)

### 5. Service Definition

Create a Kubernetes service in Harness:

- **Name**: `reference_api`
- **Type**: Kubernetes
- **Manifests**: Link to `k8s/` directory in your repository
- **Artifacts**: Docker image from your registry

## Setup Instructions

### Step 1: Import Pipelines

1. Navigate to Pipelines in Harness UI
2. Click "New Pipeline" → "Import From Git"
3. Select your GitHub connector
4. Import `build.yaml` and `deploy.yaml`

Alternatively, copy the YAML content directly:

1. Click "New Pipeline"
2. Toggle to YAML view
3. Paste the pipeline YAML
4. Save

### Step 2: Configure Variables

Update pipeline variables:

**Build Pipeline:**

- `docker_repo`: Your Docker repository (e.g., `myorg/reference-api`)

**Deploy Pipeline:**

- `environment`: Target environment (development/staging/production)
- `namespace`: Kubernetes namespace
- `image`: Docker image reference with tag

### Step 3: Configure Triggers

**Build Pipeline:**

Create a webhook trigger for automatic builds on code push:

```yaml
trigger:
  name: Build on Push
  identifier: build_on_push
  enabled: true
  source:
    type: Webhook
    spec:
      type: Github
      spec:
        type: Push
        spec:
          connectorRef: account.Github
          autoAbortPreviousExecutions: true
          payloadConditions:
            - key: <+trigger.payload.ref>
              operator: Equals
              value: refs/heads/main
```

**Deploy Pipeline:**

Create triggers for different environments:

- Manual trigger for production (requires approval)
- Automatic trigger for development on successful build
- Schedule-based trigger for staging

### Step 4: Test Pipelines

1. **Test Build Pipeline**:
   - Push code to your repository
   - Verify webhook trigger fires
   - Check stages complete successfully
   - Verify Docker image is pushed

2. **Test Deploy Pipeline**:
   - Run manually with development environment
   - Verify deployment to Kubernetes
   - Check health checks pass
   - Test API endpoints

## Pipeline Execution

### Running Build Pipeline

**Automatic (via webhook):**

- Push code to main branch
- Pipeline triggers automatically

**Manual:**

1. Navigate to Pipelines → Build Reference API
2. Click "Run"
3. Select branch/commit
4. Click "Run Pipeline"

### Running Deploy Pipeline

1. Navigate to Pipelines → Deploy Reference API
2. Click "Run"
3. Select inputs:
   - Environment (development/staging/production)
   - Namespace
   - Image tag
4. Click "Run Pipeline"
5. For production, approve at approval stage

## Monitoring and Troubleshooting

### View Execution History

- Navigate to Pipelines → [Pipeline Name] → Executions
- Click on any execution to view detailed logs

### Check Logs

- Click on any step to view its logs
- Use search and filter to find specific information

### Common Issues

#### Build Failures

**Linting errors:**

```bash
npm run lint:fix
git commit -am "Fix linting issues"
git push
```

**Test failures:**

```bash
npm test
# Fix failing tests
git commit -am "Fix tests"
git push
```

#### Deployment Failures

**Image pull errors:**

- Verify Docker registry credentials
- Check image tag exists in registry

**Health check failures:**

- Check application logs: `kubectl logs -l app=reference-api`
- Verify ConfigMap and environment variables
- Check resource limits

**Rollback:**

- Automatic rollback on failure
- Manual rollback: Harness UI → Deployments → Rollback

## Advanced Features

### Canary Deployments

Add a canary stage before full rollout:

```yaml
- step:
    type: K8sCanaryDeploy
    name: Canary Deployment
    identifier: canary_deployment
    spec:
      instanceSelection:
        type: Count
        spec:
          count: 1
      skipDryRun: false
    timeout: 10m
```

### Blue/Green Deployments

Replace rolling deployment with blue/green:

```yaml
- step:
    type: K8sBlueGreenDeploy
    name: Blue Green Deployment
    identifier: blue_green_deployment
    spec:
      skipDryRun: false
    timeout: 10m
```

### Feature Flags

Integrate Harness Feature Flags:

```yaml
- step:
    type: FlagConfiguration
    name: Enable New Feature
    identifier: enable_feature
    spec:
      feature: new_api_endpoint
      environment: <+pipeline.variables.environment>
      state: on
```

## Best Practices

1. **Use Semantic Versioning**: Tag releases with semver (v1.0.0, v1.1.0)
2. **Protect Main Branch**: Require PR approval before merging
3. **Test Locally First**: Run `npm test` and `npm run lint` before pushing
4. **Review Logs**: Always check pipeline logs even on success
5. **Monitor Deployments**: Set up Prometheus/Grafana for production monitoring
6. **Use Approval Gates**: Require approval for production deployments
7. **Regular Rollbacks**: Test rollback procedures periodically
8. **Documentation**: Keep this README updated with changes

## Security Considerations

- Store all credentials as Harness secrets
- Use RBAC to control pipeline access
- Rotate credentials regularly
- Enable audit logging
- Use signed commits for production deployments
- Scan Docker images for vulnerabilities

## Support

For issues or questions:

- Harness Documentation: https://docs.harness.io
- Community Forum: https://community.harness.io
- Support: support@harness.io
