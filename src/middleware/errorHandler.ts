import { Request, Response, NextFunction } from 'express';
import { logger } from './logger';
import { ErrorResponse } from '../types';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof AppError) {
    const errorResponse: ErrorResponse = {
      error: {
        message: err.message,
        code: err.code,
        details: err.details,
      },
    };

    logger.warn(
      {
        err,
        requestId: req.id,
        path: req.path,
        method: req.method,
      },
      'Application error'
    );

    res.status(err.statusCode).json(errorResponse);
    return;
  }

  logger.error(
    {
      err,
      requestId: req.id,
      path: req.path,
      method: req.method,
    },
    'Unhandled error'
  );

  const errorResponse: ErrorResponse = {
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    },
  };

  res.status(500).json(errorResponse);
};

export const notFoundHandler = (req: Request, res: Response) => {
  const errorResponse: ErrorResponse = {
    error: {
      message: `Route ${req.method} ${req.path} not found`,
      code: 'NOT_FOUND',
    },
  };

  res.status(404).json(errorResponse);
};
