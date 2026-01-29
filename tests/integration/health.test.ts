import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Health Routes', () => {
  describe('GET /health/live', () => {
    it('should return 200 status', async () => {
      const response = await request(app).get('/health/live');

      expect(response.status).toBe(200);
    });

    it('should return healthy status', async () => {
      const response = await request(app).get('/health/live');

      expect(response.body).toMatchObject({
        status: 'healthy',
      });
    });

    it('should include timestamp and uptime', async () => {
      const response = await request(app).get('/health/live');

      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should return valid ISO timestamp', async () => {
      const response = await request(app).get('/health/live');

      const timestamp = new Date(response.body.timestamp);
      expect(timestamp.toISOString()).toBe(response.body.timestamp);
    });
  });

  describe('GET /health/ready', () => {
    it('should return 200 status when ready', async () => {
      const response = await request(app).get('/health/ready');

      expect(response.status).toBe(200);
    });

    it('should return healthy status', async () => {
      const response = await request(app).get('/health/ready');

      expect(response.body.status).toBe('healthy');
    });

    it('should include health checks', async () => {
      const response = await request(app).get('/health/ready');

      expect(response.body.checks).toBeDefined();
      expect(response.body.checks.memory).toBeDefined();
      expect(response.body.checks.uptime).toBeDefined();
    });

    it('should have passing checks', async () => {
      const response = await request(app).get('/health/ready');

      expect(response.body.checks.memory.status).toBe('pass');
      expect(response.body.checks.uptime.status).toBe('pass');
    });

    it('should include check messages', async () => {
      const response = await request(app).get('/health/ready');

      expect(response.body.checks.memory.message).toContain('MB used');
      expect(response.body.checks.uptime.message).toMatch(/\d+s/);
    });
  });

  describe('GET /health/startup', () => {
    it('should return 200 status when started', async () => {
      const response = await request(app).get('/health/startup');

      expect(response.status).toBe(200);
    });

    it('should return healthy status', async () => {
      const response = await request(app).get('/health/startup');

      expect(response.body.status).toBe('healthy');
    });

    it('should include timestamp and uptime', async () => {
      const response = await request(app).get('/health/startup');

      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });
  });
});
