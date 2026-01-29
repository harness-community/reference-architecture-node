import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { httpLogger } from './middleware/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import healthRoutes from './routes/health';
import apiRoutes from './routes/api';
import config from './config';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(httpLogger);

  app.use('/health', healthRoutes);
  app.use(`/api/${config.apiVersion}`, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
