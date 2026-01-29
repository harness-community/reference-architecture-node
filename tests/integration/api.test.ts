import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('API Routes', () => {
  describe('GET /api/v1/items', () => {
    it('should return 200 status', async () => {
      const response = await request(app).get('/api/v1/items');

      expect(response.status).toBe(200);
    });

    it('should return array of items', async () => {
      const response = await request(app).get('/api/v1/items');

      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.count).toBeDefined();
    });

    it('should return items with correct structure', async () => {
      const response = await request(app).get('/api/v1/items');

      if (response.body.data.length > 0) {
        const item = response.body.data[0];
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
        expect(item).toHaveProperty('description');
        expect(item).toHaveProperty('createdAt');
        expect(item).toHaveProperty('updatedAt');
      }
    });
  });

  describe('POST /api/v1/items', () => {
    it('should create a new item', async () => {
      const newItem = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const response = await request(app).post('/api/v1/items').send(newItem);

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({
        name: newItem.name,
        description: newItem.description,
      });
      expect(response.body.data.id).toBeDefined();
    });

    it('should return 400 for invalid data', async () => {
      const invalidItem = {
        name: '',
        description: '',
      };

      const response = await request(app).post('/api/v1/items').send(invalidItem);

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 400 for missing fields', async () => {
      const invalidItem = {
        name: 'Test Item',
      };

      const response = await request(app).post('/api/v1/items').send(invalidItem);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject excessively long names', async () => {
      const invalidItem = {
        name: 'a'.repeat(101),
        description: 'Test',
      };

      const response = await request(app).post('/api/v1/items').send(invalidItem);

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/items/:id', () => {
    it('should return item by id', async () => {
      const createResponse = await request(app)
        .post('/api/v1/items')
        .send({ name: 'Test', description: 'Test' });

      const itemId = createResponse.body.data.id;

      const response = await request(app).get(`/api/v1/items/${itemId}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(itemId);
    });

    it('should return 404 for nonexistent item', async () => {
      const response = await request(app).get('/api/v1/items/99999');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('ITEM_NOT_FOUND');
    });
  });

  describe('PUT /api/v1/items/:id', () => {
    it('should update an item', async () => {
      const createResponse = await request(app)
        .post('/api/v1/items')
        .send({ name: 'Original', description: 'Original' });

      const itemId = createResponse.body.data.id;

      const updateResponse = await request(app)
        .put(`/api/v1/items/${itemId}`)
        .send({ name: 'Updated' });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.data.name).toBe('Updated');
      expect(updateResponse.body.data.description).toBe('Original');
    });

    it('should return 404 for nonexistent item', async () => {
      const response = await request(app)
        .put('/api/v1/items/99999')
        .send({ name: 'Updated' });

      expect(response.status).toBe(404);
    });

    it('should return 400 for invalid update data', async () => {
      const createResponse = await request(app)
        .post('/api/v1/items')
        .send({ name: 'Test', description: 'Test' });

      const itemId = createResponse.body.data.id;

      const response = await request(app).put(`/api/v1/items/${itemId}`).send({ name: '' });

      expect(response.status).toBe(400);
    });

    it('should require at least one field to update', async () => {
      const createResponse = await request(app)
        .post('/api/v1/items')
        .send({ name: 'Test', description: 'Test' });

      const itemId = createResponse.body.data.id;

      const response = await request(app).put(`/api/v1/items/${itemId}`).send({});

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/v1/items/:id', () => {
    it('should delete an item', async () => {
      const createResponse = await request(app)
        .post('/api/v1/items')
        .send({ name: 'Test', description: 'Test' });

      const itemId = createResponse.body.data.id;

      const deleteResponse = await request(app).delete(`/api/v1/items/${itemId}`);

      expect(deleteResponse.status).toBe(204);

      const getResponse = await request(app).get(`/api/v1/items/${itemId}`);
      expect(getResponse.status).toBe(404);
    });

    it('should return 404 for nonexistent item', async () => {
      const response = await request(app).delete('/api/v1/items/99999');

      expect(response.status).toBe(404);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/api/v1/unknown');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});
