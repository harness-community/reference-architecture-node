import { Router, Request, Response } from 'express';
import { HealthStatus } from '../types';

const router = Router();

const startTime = Date.now();

router.get('/live', (_req: Request, res: Response) => {
  const healthStatus: HealthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - startTime) / 1000),
  };

  res.json(healthStatus);
});

router.get('/ready', (_req: Request, res: Response) => {
  const checks = {
    memory: {
      status: 'pass' as const,
      message: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB used`,
    },
    uptime: {
      status: 'pass' as const,
      message: `${Math.floor((Date.now() - startTime) / 1000)}s`,
    },
  };

  const allChecksPass = Object.values(checks).every((check) => check.status === 'pass');

  const healthStatus: HealthStatus = {
    status: allChecksPass ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - startTime) / 1000),
    checks,
  };

  const statusCode = allChecksPass ? 200 : 503;
  res.status(statusCode).json(healthStatus);
});

router.get('/startup', (_req: Request, res: Response) => {
  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
  const isStarted = uptimeSeconds >= 0;

  const healthStatus: HealthStatus = {
    status: isStarted ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: uptimeSeconds,
  };

  const statusCode = isStarted ? 200 : 503;
  res.status(statusCode).json(healthStatus);
});

export default router;
