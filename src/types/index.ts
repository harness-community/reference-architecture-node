export interface Item {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateItemDto {
  name: string;
  description: string;
}

export interface UpdateItemDto {
  name?: string;
  description?: string;
}

export interface ErrorResponse {
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  checks?: {
    [key: string]: {
      status: 'pass' | 'fail';
      message?: string;
    };
  };
}
