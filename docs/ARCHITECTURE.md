# Architecture Overview

This document describes the architecture, design patterns, and technical decisions of the Reference Architecture Node.js application.

## System Overview

```
┌─────────────┐
│   Ingress   │ (nginx-ingress)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Service   │ (ClusterIP, port 80)
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│      Deployment (3 replicas)    │
│  ┌───────────────────────────┐  │
│  │   Pod (reference-api)     │  │
│  │  ┌─────────────────────┐  │  │
│  │  │  Express.js App     │  │  │
│  │  │  - TypeScript       │  │  │
│  │  │  - Port 3000        │  │  │
│  │  │  - Health Probes    │  │  │
│  │  └─────────────────────┘  │  │
│  └───────────────────────────┘  │
│  ┌───────────────────────────┐  │
│  │   ConfigMap               │  │
│  │   - Environment vars      │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## Application Architecture

### Layered Architecture

```
┌─────────────────────────────────────┐
│         HTTP Layer                  │
│  (Middleware, CORS, Security)       │
└────────────────┬────────────────────┘
                 │
┌────────────────▼────────────────────┐
│         Route Layer                 │
│  (Health Routes, API Routes)        │
└────────────────┬────────────────────┘
                 │
┌────────────────▼────────────────────┐
│       Validation Layer              │
│  (Joi Schemas, Input Validation)    │
└────────────────┬────────────────────┘
                 │
┌────────────────▼────────────────────┐
│       Service Layer                 │
│  (Business Logic, Data Operations)  │
└────────────────┬────────────────────┘
                 │
┌────────────────▼────────────────────┐
│        Data Layer                   │
│  (In-memory Store)                  │
└─────────────────────────────────────┘
```

### Component Breakdown

#### 1. Entry Point (`src/index.ts`)

- Initializes the Express application
- Starts HTTP server
- Handles graceful shutdown
- Manages process signals (SIGTERM, SIGINT)
- Catches unhandled errors

**Key Features:**

- 10-second graceful shutdown timeout
- Process signal handling
- Unhandled rejection logging

#### 2. Application Setup (`src/app.ts`)

- Configures Express middleware
- Registers routes
- Sets up error handling

**Middleware Stack (in order):**

1. Helmet (security headers)
2. CORS
3. Body parsers (JSON, URL-encoded)
4. Pino HTTP logger
5. Routes
6. 404 handler
7. Global error handler

#### 3. Configuration (`src/config/`)

- Centralized configuration management
- Environment variable loading
- Type-safe configuration object

**Configuration Sources:**

1. `.env` file (via dotenv)
2. Environment variables
3. Default values

#### 4. Middleware (`src/middleware/`)

**Logger Middleware (`logger.ts`):**

- Pino-based structured JSON logging
- Request ID tracking
- Automatic log level based on status code
- Pretty printing in development

**Error Handler Middleware (`errorHandler.ts`):**

- Centralized error handling
- Typed error responses
- Custom AppError class
- 404 handler for unknown routes

#### 5. Routes (`src/routes/`)

**Health Routes (`health.ts`):**

- `/health/live` - Basic liveness check
- `/health/ready` - Readiness with dependency checks
- `/health/startup` - Startup verification

**API Routes (`api.ts`):**

- RESTful endpoints for items CRUD
- Input validation with Joi
- Proper HTTP status codes
- Error handling with AppError

#### 6. Services (`src/services/`)

**Data Service (`dataService.ts`):**

- In-memory data store (Map-based)
- CRUD operations
- Singleton pattern
- Seed data for demos

**Design Decisions:**

- In-memory storage for simplicity
- Map for O(1) lookups
- Auto-incrementing IDs
- Sample data seeding

#### 7. Types (`src/types/`)

- Centralized TypeScript type definitions
- DTOs (Data Transfer Objects)
- API response types
- Domain models

## Request Flow

### Successful Request

```
1. HTTP Request arrives
   │
2. Helmet applies security headers
   │
3. CORS validation
   │
4. Body parsing
   │
5. Pino logs request with ID
   │
6. Router matches route
   │
7. Validation middleware (Joi)
   │
8. Route handler executes
   │
9. Service layer processes business logic
   │
10. Data layer performs operation
   │
11. Response sent to client
   │
12. Pino logs response
```

### Error Request

```
1. HTTP Request arrives
   │
2-7. (Same as successful)
   │
8. Error thrown (validation, not found, etc.)
   │
9. Express error handler catches error
   │
10. AppError logged with Pino
   │
11. Formatted error response sent
   │
12. Pino logs error response
```

## Data Model

### Item Entity

```typescript
interface Item {
  id: string;           // Auto-incrementing ID
  name: string;         // 1-100 characters
  description: string;  // 1-500 characters
  createdAt: Date;      // Timestamp
  updatedAt: Date;      // Timestamp
}
```

### DTOs

```typescript
// Create
interface CreateItemDto {
  name: string;
  description: string;
}

// Update
interface UpdateItemDto {
  name?: string;
  description?: string;
}
```

## Error Handling Strategy

### Error Types

1. **Validation Errors** (400)
   - Invalid input data
   - Schema validation failures
   - Field-level error details

2. **Not Found Errors** (404)
   - Resource doesn't exist
   - Unknown routes

3. **Internal Errors** (500)
   - Unexpected exceptions
   - Unhandled errors

### Error Response Format

```json
{
  "error": {
    "message": "Human-readable message",
    "code": "ERROR_CODE",
    "details": {
      "field": "error details"
    }
  }
}
```

## Logging Strategy

### Log Levels

- `debug` - Detailed debug information
- `info` - General informational messages (default)
- `warn` - Warning messages (4xx responses)
- `error` - Error messages (5xx responses, exceptions)

### Log Format

**Development:**

```
[timestamp] INFO: GET /api/v1/items 200
```

**Production (JSON):**

```json
{
  "level": "info",
  "time": "2024-01-28T10:30:00.000Z",
  "req": {
    "id": "uuid",
    "method": "GET",
    "url": "/api/v1/items"
  },
  "res": {
    "statusCode": 200
  },
  "responseTime": 5
}
```

### Logged Information

- Request ID (for tracing)
- HTTP method and URL
- Status code
- Response time
- Error details (when applicable)
- User agent (optional)

## Security Measures

### 1. Helmet Security Headers

```typescript
helmet() // Enables all default headers:
// - X-DNS-Prefetch-Control
// - X-Frame-Options
// - X-Content-Type-Options
// - X-XSS-Protection
// - Strict-Transport-Security
// - etc.
```

### 2. CORS Configuration

```typescript
cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true
})
```

### 3. Input Validation

- Joi schema validation
- Type checking with TypeScript
- Length limits on strings
- Required field enforcement

### 4. Container Security

- Non-root user (UID 1001)
- Minimal base image (Alpine)
- No unnecessary packages
- Security context in Kubernetes

### 5. Error Message Sanitization

- No stack traces in production
- Generic error messages for 500s
- Detailed errors only for 4xx

## Performance Considerations

### 1. In-memory Storage

**Pros:**

- O(1) lookups and inserts
- No network latency
- Simple implementation

**Cons:**

- Not persistent
- Limited by RAM
- Not suitable for production

**Future:** Replace with PostgreSQL for persistence and scalability.

### 2. Logging Performance

- Asynchronous logging with Pino
- Minimal serialization overhead
- Conditional pretty-printing (dev only)

### 3. Middleware Optimization

- Middleware order optimized
- Early rejection of invalid requests
- Minimal processing overhead

## Scalability

### Horizontal Scaling

The application is designed to scale horizontally:

- **Stateless**: No session state in memory
- **12-Factor**: Environment-based configuration
- **Health Checks**: Kubernetes can manage pod lifecycle
- **Graceful Shutdown**: No dropped connections

### Current Limitations

1. **In-memory Data**: Not shared across instances
2. **No Distributed Locking**: Not needed for read-only operations
3. **No Caching Layer**: Each instance has its own data

### Scaling Strategy

```
1-100 RPS:    3 replicas (current)
100-1000 RPS: 5-10 replicas + database
1000+ RPS:    10+ replicas + caching + database read replicas
```

## Monitoring & Observability

### Health Checks

Three types for different purposes:

1. **Liveness** (`/health/live`)
   - Always returns 200
   - Kubernetes restarts pod if fails

2. **Readiness** (`/health/ready`)
   - Checks memory usage
   - Checks uptime
   - Kubernetes stops sending traffic if fails

3. **Startup** (`/health/startup`)
   - One-time check on startup
   - 60-second timeout
   - Prevents premature traffic

### Metrics (Future)

Recommended additions:

- Prometheus metrics endpoint
- Request rate, duration, error rate
- Active connections
- Memory/CPU usage
- Custom business metrics

### Tracing (Future)

Recommended additions:

- OpenTelemetry integration
- Distributed tracing
- Request correlation
- Service dependency mapping

## Deployment Architecture

### Container Image

**Multi-stage Build:**

```
Stage 1: dependencies (full Node.js)
  - Install production dependencies
  - Copy to temp directory
  - Install dev dependencies
  - ~800MB

Stage 2: build (full Node.js)
  - Copy dependencies
  - Build TypeScript
  - Run tests
  - ~900MB

Stage 3: production (Alpine)
  - Copy only production node_modules
  - Copy built JavaScript
  - Non-root user
  - ~150MB final image
```

### Kubernetes Deployment

**Replica Strategy:**

- 3 replicas by default
- Rolling update strategy
- Max surge: 1
- Max unavailable: 0

**Resource Allocation:**

- Requests: 128Mi memory, 100m CPU
- Limits: 256Mi memory, 200m CPU

**Health Probe Configuration:**

- Startup: 5s period, 12 retries (60s total)
- Readiness: 10s period, 3 retries
- Liveness: 30s period, 3 retries

## CI/CD Architecture

### Build Pipeline

```
1. Code Quality Stage
   ├─ Install dependencies
   └─ Parallel:
      ├─ Lint
      ├─ Type check
      └─ Test

2. Build and Push Stage
   ├─ Build Docker image
   └─ Push with tags:
      ├─ Build ID
      ├─ Commit SHA
      └─ latest
```

### Deploy Pipeline

```
1. Environment Selection
   └─ Validate inputs

2. Deploy to Kubernetes
   ├─ Rolling deployment
   ├─ Health check verification
   └─ Smoke tests

3. Production Approval (conditional)
   └─ Manual approval required
```

## Technology Choices

### Why TypeScript?

- Type safety catches bugs at compile time
- Better IDE autocomplete and refactoring
- Industry standard for Node.js
- Easy to maintain and understand

### Why Express?

- Battle-tested and reliable
- Huge ecosystem
- Simple and minimal
- Easy to understand

### Why Pino?

- Fastest Node.js logger
- JSON output for structured logging
- Low overhead
- Good cloud-native integration

### Why Joi?

- Schema-based validation
- Detailed error messages
- TypeScript integration
- Better than manual validation

### Why Alpine Linux?

- Minimal image size
- Security-focused
- Fast downloads
- Good Docker support

## Design Patterns

### 1. Singleton Pattern

**Data Service:**

```typescript
class DataService { }
export const dataService = new DataService();
```

**Rationale:** Single shared instance for in-memory data.

### 2. Factory Pattern

**App Creation:**

```typescript
export function createApp(): Express { }
```

**Rationale:** Testable app creation without side effects.

### 3. Middleware Chain

**Express Middleware:**

```typescript
app.use(helmet());
app.use(cors());
app.use(express.json());
```

**Rationale:** Composable request processing pipeline.

### 4. Error-First Callbacks

**Error Handling:**

```typescript
app.use((err, req, res, next) => { });
```

**Rationale:** Standard Node.js error handling pattern.

### 5. DTO Pattern

**Data Transfer:**

```typescript
interface CreateItemDto { }
interface UpdateItemDto { }
```

**Rationale:** Clear contract for API inputs.

## Future Enhancements

### Short Term

1. Add Swagger/OpenAPI documentation
2. Add Prometheus metrics
3. Add request rate limiting
4. Add response caching

### Medium Term

1. Replace in-memory store with PostgreSQL
2. Add Redis caching layer
3. Add JWT authentication
4. Add OpenTelemetry tracing

### Long Term

1. Add GraphQL API
2. Add WebSocket support
3. Add message queue integration
4. Add event sourcing

## Testing Strategy

### Unit Tests

- Service layer business logic
- Utility functions
- Edge cases and error conditions

### Integration Tests

- API endpoint functionality
- Request/response validation
- Error handling
- Health checks

### Coverage Goals

- 70%+ overall coverage
- 80%+ for service layer
- 90%+ for critical paths

### Test Organization

```
tests/
├── unit/
│   └── dataService.test.ts
└── integration/
    ├── health.test.ts
    └── api.test.ts
```

## Configuration Management

### Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| PORT | Server port | 3000 |
| NODE_ENV | Environment | development |
| LOG_LEVEL | Logging level | info |
| CORS_ORIGIN | CORS origins | * |

### Configuration Sources (Priority)

1. Environment variables (highest)
2. .env file
3. Default values (lowest)

## Conclusion

This reference architecture demonstrates patterns and practices for Node.js applications with a focus on:

- Type safety and code quality
- Proper error handling
- Structured logging
- Security best practices
- Kubernetes-native deployment
- CI/CD automation with Harness

It's designed as a learning resource and starting point for adaptation to your specific needs.
