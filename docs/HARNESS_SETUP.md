# Harness Setup Guide

Complete guide for setting up Harness CI/CD pipelines for the Reference Architecture Node.js application.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Account Setup](#account-setup)
- [Connectors Configuration](#connectors-configuration)
- [Pipeline Setup](#pipeline-setup)
- [Secrets Management](#secrets-management)
- [Triggers and Automation](#triggers-and-automation)
- [Advanced Features](#advanced-features)
- [Troubleshooting](#troubleshooting)

## Overview

This reference architecture includes two Harness pipelines:

1. **Build Pipeline** - Builds, tests, and publishes Docker images
2. **Deploy Pipeline** - Deploys to Kubernetes with health verification

### Pipeline Architecture

```
┌─────────────────┐
│  Code Push      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Build Pipeline │
│  - Lint         │
│  - Test         │
│  - Build Image  │
│  - Push to ECR  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Deploy Pipeline │
│  - Validate     │
│  - K8s Deploy   │
│  - Health Check │
│  - Approval*    │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│   Production    │
└─────────────────┘
```

*Approval only for production

## Prerequisites

### Required Accounts

- **Harness Account** - Sign up at https://app.harness.io/auth/#/signup
- **GitHub Account** - For source code repository
- **Docker Registry** - Docker Hub, ECR, GCR, or ACR
- **Kubernetes Cluster** - EKS, GKE, AKS, or self-managed

### Required Permissions

- **GitHub**: Repository admin or write access
- **Docker Registry**: Push/pull permissions
- **Kubernetes**: Cluster admin or namespace admin
- **Harness**: Project admin or higher

### Local Tools (Optional)

```bash
# Harness CLI
curl -LO https://github.com/harness/harness-cli/releases/latest/download/harness-darwin-amd64
chmod +x harness-darwin-amd64
sudo mv harness-darwin-amd64 /usr/local/bin/harness

# Verify installation
harness version
```

## Account Setup

### 1. Create Harness Account

1. Navigate to https://app.harness.io/auth/#/signup
2. Sign up with email or SSO
3. Verify email address
4. Complete onboarding wizard

### 2. Create Organization

```
Settings → Organizations → + New Organization

Name: Default (or your org name)
Identifier: default
Description: Organization for reference architectures
```

### 3. Create Project

```
Projects → + New Project

Name: Reference Architecture
Identifier: reference_architecture
Organization: default
Description: Node.js reference architecture with Harness CI/CD
```

## Connectors Configuration

Connectors allow Harness to integrate with external systems.

### GitHub Connector

#### Via UI

1. Navigate to **Project Setup → Connectors → + New Connector**
2. Select **Code Repositories → GitHub**
3. Configure:

```
Name: Github
URL Type: Repository
Connection Type: HTTP
GitHub Repository URL: https://github.com/your-org/reference-architecture-node
Username: your-github-username
Personal Access Token: Create new → Save as secret "github_pat"
Enable API access: Yes
Validation: Test connection
```

1. Click **Save and Continue**

#### Via YAML

```yaml
connector:
  name: Github
  identifier: Github
  orgIdentifier: default
  projectIdentifier: reference_architecture
  type: Github
  spec:
    url: https://github.com/your-org/reference-architecture-node
    validationRepo: your-org/reference-architecture-node
    authentication:
      type: Http
      spec:
        type: UsernameToken
        spec:
          username: your-username
          tokenRef: github_pat
    apiAccess:
      type: Token
      spec:
        tokenRef: github_pat
    executeOnDelegate: false
    type: Repo
```

#### GitHub Personal Access Token

Create at: https://github.com/settings/tokens

Required scopes:

- `repo` (Full control of private repositories)
- `admin:repo_hook` (Write repository hooks)

### Docker Registry Connector

#### Docker Hub

```
Name: DockerHub
Type: Docker Registry
Provider Type: Docker Hub
Docker Registry URL: https://index.docker.io/v2/
Username: your-docker-username
Password: Create secret "docker_password"
```

#### AWS ECR

```
Name: AWS_ECR
Type: Docker Registry
Provider Type: AWS
AWS Region: us-east-1
Registry ID: your-aws-account-id
Authentication: AWS Access Key
Access Key: Create secret "aws_access_key"
Secret Key: Create secret "aws_secret_key"
```

#### GCP GCR

```
Name: GCP_GCR
Type: Docker Registry
Provider Type: GCR
Registry Hostname: gcr.io
GCP Project ID: your-project-id
Authentication: Service Account Key
Service Account Key: Upload JSON key file
```

#### Azure ACR

```
Name: Azure_ACR
Type: Docker Registry
Provider Type: ACR
Subscription ID: your-subscription-id
Registry Name: your-registry-name
Resource Group: your-resource-group
Authentication: Service Principal
Client ID: Create secret "azure_client_id"
Client Secret: Create secret "azure_client_secret"
Tenant ID: your-tenant-id
```

### Kubernetes Cluster Connector

#### Via Delegate (Recommended)

1. Install Harness Delegate in your cluster:

```bash
# Download delegate manifest
harness delegate apply \
  --delegate-name k8s-delegate \
  --delegate-type kubernetes \
  --namespace harness-delegate-ng

# Or use kubectl
kubectl apply -f https://app.harness.io/storage/harness-download/delegate-kubernetes/harness-delegate.yaml
```

1. Create connector:

```
Name: k8s_cluster
Type: Kubernetes Cluster
Details: Use the credentials of a specific Harness Delegate
Delegate: k8s-delegate
Namespace: default (or specific namespace)
```

#### Via Kubeconfig

```
Name: k8s_cluster
Type: Kubernetes Cluster
Details: Specify master URL and credentials
Master URL: https://your-k8s-api-server:6443
Authentication: Service Account Token
Service Account Token: Create secret "k8s_token"
```

Get service account token:

```bash
# Create service account
kubectl create serviceaccount harness-sa -n default

# Create cluster role binding
kubectl create clusterrolebinding harness-admin \
  --clusterrole=cluster-admin \
  --serviceaccount=default:harness-sa

# Get token
kubectl create token harness-sa -n default
```

## Pipeline Setup

### Method 1: Import from Git (Recommended)

1. Navigate to **Pipelines → + Create a Pipeline**
2. Select **Import from Git**
3. Configure:

```
Name: Build Reference API
Identifier: build_reference_api
Repository: Github (connector)
Git Branch: main
YAML Path: .harness/pipelines/build.yaml
Import Pipeline: Yes
```

1. Repeat for deploy pipeline:

```
Name: Deploy Reference API
Identifier: deploy_reference_api
Repository: Github (connector)
Git Branch: main
YAML Path: .harness/pipelines/deploy.yaml
```

### Method 2: Copy YAML Directly

1. Navigate to **Pipelines → + Create a Pipeline**
2. Enter pipeline name
3. Toggle **YAML** view
4. Copy contents of `.harness/pipelines/build.yaml`
5. Paste and save
6. Repeat for deploy pipeline

### Method 3: Harness CLI

```bash
# Login
harness login

# Create build pipeline
harness pipeline create \
  --org default \
  --project reference_architecture \
  --file .harness/pipelines/build.yaml

# Create deploy pipeline
harness pipeline create \
  --org default \
  --project reference_architecture \
  --file .harness/pipelines/deploy.yaml
```

## Secrets Management

### Create Secrets

#### Via UI

1. Navigate to **Project Setup → Secrets → + New Secret → Text**
2. Create the following secrets:

| Secret Name | Type | Value |
|-------------|------|-------|
| `github_pat` | Text | GitHub Personal Access Token |
| `docker_password` | Text | Docker Hub password |
| `slack_webhook` | Text | Slack webhook URL |
| `k8s_token` | Text | Kubernetes service account token |

For file secrets (like GCP service account):

1. **+ New Secret → File**
2. Upload file
3. Save

#### Via CLI

```bash
# Create text secret
harness secret create \
  --name github_pat \
  --value "ghp_xxxxxxxxxxxxx"

# Create file secret
harness secret create-file \
  --name gcp_sa_key \
  --file ./service-account.json
```

### Reference Secrets in Pipelines

```yaml
# Text secret
password: <+secrets.getValue("docker_password")>

# File secret
serviceAccountKeyFile: <+secrets.getValue("gcp_sa_key")>
```

## Service and Environment Setup

### Create Service

1. Navigate to **Services → + New Service**
2. Configure:

```
Name: reference_api
Service Type: Kubernetes
Deployment Type: Kubernetes
```

1. Add **Manifests**:

```
Manifest Type: K8s Manifest
Store: Github
Repository: reference-architecture-node
Branch: main
File/Folder Path: k8s/
```

1. Add **Artifact Source**:

```
Artifact Repository Type: Docker Registry
Docker Registry: DockerHub (connector)
Image Path: your-dockerhub-username/reference-api
Tag: <+input>
```

### Create Environments

Create three environments:

#### Development

```
Name: development
Environment Type: Non-Production
Identifier: development
Description: Development environment
```

Add Infrastructure:

```
Name: dev-k8s
Type: Kubernetes
Cluster: k8s_cluster (connector)
Namespace: development
```

#### Staging

```
Name: staging
Environment Type: Pre-Production
Identifier: staging
Description: Staging environment
```

Add Infrastructure:

```
Name: staging-k8s
Type: Kubernetes
Cluster: k8s_cluster (connector)
Namespace: staging
```

#### Production

```
Name: production
Environment Type: Production
Identifier: production
Description: Production environment
```

Add Infrastructure:

```
Name: prod-k8s
Type: Kubernetes
Cluster: k8s_cluster (connector)
Namespace: production
```

### Create User Groups

For production approvals:

1. Navigate to **Account Settings → Access Control → User Groups**
2. Create group:

```
Name: Production Approvers
Identifier: Production_Approvers
Description: Users who can approve production deployments
Users: Add users
```

## Configure Pipeline Variables

### Build Pipeline Variables

Edit `build.yaml` or update in UI:

```yaml
variables:
  - name: docker_repo
    type: String
    value: your-dockerhub-username/reference-api
    description: Docker repository name
```

### Deploy Pipeline Variables

Default values can be set, but will prompt for input:

```yaml
variables:
  - name: environment
    type: String
    value: <+input>
    default: development
  - name: namespace
    type: String
    value: <+input>
    default: default
  - name: image
    type: String
    value: <+input>
```

## Triggers and Automation

### GitHub Webhook Trigger (Build Pipeline)

1. Navigate to **Build Pipeline → Triggers → + New Trigger**
2. Configure:

```
Name: Build on Push
Type: Webhook
Webhook Type: GitHub
Connector: Github
Event: Push
Repository: reference-architecture-node
Branch: main
Auto-abort previous executions: Yes
```

1. Copy webhook URL
2. Add to GitHub repository:
   - Go to repository **Settings → Webhooks → Add webhook**
   - Payload URL: Paste Harness webhook URL
   - Content type: `application/json`
   - Events: **Just the push event**
   - Active: Yes

### Scheduled Trigger (Deploy to Staging)

1. Navigate to **Deploy Pipeline → Triggers → + New Trigger**
2. Configure:

```
Name: Daily Staging Deploy
Type: Scheduled (Cron)
Cron Expression: 0 2 * * * (2 AM daily)
Pipeline Input:
  environment: staging
  namespace: staging
  image: your-dockerhub-username/reference-api:latest
```

### Pipeline Success Trigger

Deploy automatically after successful build:

1. Navigate to **Deploy Pipeline → Triggers → + New Trigger**
2. Configure:

```
Name: Deploy Dev on Build Success
Type: New Artifact
Service: reference_api
Artifact: Docker
Pipeline Input:
  environment: development
  namespace: development
  image: <+trigger.artifact.image>
```

## Notifications

### Slack Notifications

#### 1. Create Slack Webhook

1. Go to https://api.slack.com/apps
2. Create new app
3. Enable Incoming Webhooks
4. Add webhook to workspace
5. Copy webhook URL
6. Save as Harness secret: `slack_webhook`

#### 2. Configure in Pipeline

Already configured in pipeline YAML:

```yaml
notificationRules:
  - name: Build Failed
    pipelineEvents:
      - type: PipelineFailed
    notificationMethod:
      type: Slack
      spec:
        slackWebhookUrl: <+secrets.getValue("slack_webhook")>
```

### Email Notifications

```yaml
notificationRules:
  - name: Deployment Success
    pipelineEvents:
      - type: PipelineSuccess
    notificationMethod:
      type: Email
      spec:
        userGroups:
          - Production_Approvers
        recipients:
          - admin@example.com
```

## Testing Pipelines

### Test Build Pipeline

1. Navigate to **Pipelines → Build Reference API**
2. Click **Run**
3. Select:
   - **Git Branch**: main
   - **Trigger Type**: Manual
4. Click **Run Pipeline**
5. Monitor execution:
   - Watch stages complete
   - Review logs
   - Verify image in registry

### Test Deploy Pipeline

1. Navigate to **Pipelines → Deploy Reference API**
2. Click **Run**
3. Provide inputs:
   - **environment**: development
   - **namespace**: development
   - **image**: your-dockerhub-username/reference-api:latest
4. Click **Run Pipeline**
5. Verify deployment:
   - Check Kubernetes pods
   - Test health endpoints
   - Review logs

## Advanced Features

### Canary Deployment

Add to deploy pipeline:

```yaml
- step:
    type: K8sCanaryDeploy
    name: Canary Deploy 25%
    identifier: canary_25
    spec:
      instanceSelection:
        type: Percentage
        spec:
          percentage: 25
      skipDryRun: false
    timeout: 10m

- step:
    type: K8sCanaryDelete
    name: Promote or Rollback
    identifier: promote_rollback
    spec:
      skipDryRun: false
    when:
      stageStatus: Success
    timeout: 10m
```

### Blue/Green Deployment

Replace rolling deployment:

```yaml
- step:
    type: K8sBlueGreenDeploy
    name: Blue Green Deploy
    identifier: blue_green_deploy
    spec:
      skipDryRun: false
    timeout: 10m

- step:
    type: K8sBlueGreenSwapServices
    name: Swap Services
    identifier: swap_services
    spec:
      skipDryRun: false
    timeout: 10m
```

### Feature Flags

1. Enable Feature Flags in project
2. Create feature flag:

```
Name: new_api_endpoint
Type: Boolean
Default: false
```

1. Add to pipeline:

```yaml
- step:
    type: FlagConfiguration
    name: Enable Feature
    identifier: enable_feature
    spec:
      feature: new_api_endpoint
      environment: <+pipeline.variables.environment>
      state: on
```

### Policy as Code

Create OPA policy:

```rego
package pipeline

deny[msg] {
  input.pipeline.stages[_].type == "Deployment"
  input.pipeline.stages[_].spec.environment.identifier == "production"
  not input.pipeline.stages[_].spec.approvalSteps
  msg := "Production deployments require approval"
}
```

Apply policy:

1. **Account Settings → Policies → + New Policy**
2. Upload policy
3. Enable for pipelines

### Service Level Objectives (SLOs)

1. Navigate to **SRM → SLOs → + New SLO**
2. Configure:

```
Name: API Availability
Type: Availability
Target: 99.9%
Service: reference_api
Environment: production
Health Source: Prometheus/Datadog
```

### Chaos Engineering

Integrate with Harness Chaos Engineering:

```yaml
- step:
    type: ChaosStep
    name: Pod Delete Chaos
    identifier: pod_chaos
    spec:
      chaosEngine: pod-delete
      chaosExperiment: pod-delete
      expectedOutcome: pass
```

## Monitoring and Observability

### Pipeline Dashboard

View in Harness UI:

- **Deployments → Overview**
- Filter by service, environment, time
- View success rate, MTTR, deployment frequency

### Audit Trail

1. Navigate to **Account Settings → Audit Trail**
2. Filter by:
   - Resource type (Pipeline, Connector, etc.)
   - Action (Create, Update, Delete)
   - User
   - Time range

### Execution History

1. Navigate to pipeline
2. Click **Executions** tab
3. View:
   - All executions
   - Success/failure rate
   - Duration trends
   - Logs for each execution

## Troubleshooting

### Build Pipeline Failures

#### Tests Failing

```bash
# Run tests locally
npm test

# Check specific test
npm test -- tests/unit/dataService.test.ts

# Fix and commit
git commit -am "Fix tests"
git push
```

#### Docker Build Failing

```bash
# Test build locally
docker build -t test .

# Check Dockerfile syntax
docker build --no-cache -t test .

# Review build logs in Harness
```

#### Image Push Failing

```
Error: denied: requested access to the resource is denied

Solution:
1. Verify Docker registry credentials
2. Check image name format
3. Ensure registry connector is working
4. Test: harness connector test --name DockerHub
```

### Deploy Pipeline Failures

#### Image Pull Error

```
Error: ErrImagePull / ImagePullBackOff

Solutions:
1. Verify image exists in registry
2. Check image pull secret
3. Verify image name in deployment
4. kubectl describe pod <pod-name>
```

#### Health Check Failures

```
Error: Readiness probe failed

Solutions:
1. Check application logs: kubectl logs <pod-name>
2. Verify health endpoint: kubectl exec <pod-name> -- wget -q -O- http://localhost:3000/health/ready
3. Increase initialDelaySeconds in probe config
4. Check resource limits
```

#### Rollback Not Working

```
Error: No previous revision to rollback to

Solutions:
1. Verify rollout history: kubectl rollout history deployment/reference-api
2. Check deployment annotations
3. Ensure failureStrategy is configured
```

### Connector Issues

#### GitHub Connector

```
Error: Authentication failed

Solutions:
1. Verify PAT is valid and not expired
2. Check PAT has required scopes
3. Test connection in Harness UI
4. Regenerate PAT if needed
```

#### Kubernetes Connector

```
Error: Unable to connect to Kubernetes cluster

Solutions:
1. Verify delegate is running: kubectl get pods -n harness-delegate-ng
2. Check cluster connectivity
3. Verify service account permissions
4. Test: kubectl auth can-i create deployments
```

## Best Practices

### 1. Pipeline Organization

- Use separate pipelines for build and deploy
- Create reusable templates for common steps
- Use pipeline variables for configuration
- Enable auto-abort for redundant executions

### 2. Security

- Store all credentials as secrets
- Use RBAC to control access
- Enable audit logging
- Rotate credentials regularly
- Use image scanning

### 3. Reliability

- Always include health checks
- Configure automatic rollback
- Use approval gates for production
- Test in lower environments first
- Monitor deployment metrics

### 4. Performance

- Enable caching for dependencies
- Run tests in parallel
- Use appropriate instance types
- Optimize Docker build

### 5. Observability

- Configure notifications
- Use structured logging
- Track deployment metrics
- Set up SLOs
- Enable distributed tracing

## Next Steps

1. **Set up monitoring**: Integrate Prometheus/Datadog
2. **Add database**: PostgreSQL with migrations
3. **Implement caching**: Redis integration
4. **Add authentication**: JWT tokens
5. **API documentation**: Swagger/OpenAPI
6. **Load testing**: k6 or Artillery
7. **Security scanning**: Trivy or Snyk
8. **Compliance**: Policy as Code

## Resources

- **Harness Documentation**: https://docs.harness.io
- **Harness University**: https://university.harness.io
- **Community Forum**: https://community.harness.io
- **API Reference**: https://apidocs.harness.io
- **GitHub Examples**: https://github.com/harness-community

## Support

- **Harness Support**: support@harness.io
- **Community Slack**: https://harnesscommunity.slack.com
- **Documentation**: https://docs.harness.io
- **Status Page**: https://status.harness.io
