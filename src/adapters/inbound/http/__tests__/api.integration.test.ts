/**
 * API Integration Tests
 * Tests HTTP endpoints with Supertest
 */

import request from 'supertest';
import { createApp } from '../../../../infrastructure/server/app';
import { Application } from 'express';

describe('API Integration Tests', () => {
  let app: Application;

  beforeAll(() => {
    app = createApp();
  });

  describe('Health Check', () => {
    it('GET /health should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('service', 'FuelEU Maritime Backend');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('Routes API', () => {
    it('GET /api/v1/routes should return all routes', async () => {
      const response = await request(app)
        .get('/api/v1/routes')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('count');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.count).toBeGreaterThan(0);
    });

    it('GET /api/v1/routes/:id should return specific route', async () => {
      const response = await request(app)
        .get('/api/v1/routes/R001')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('routeId', 'R001');
      expect(response.body.data).toHaveProperty('vesselType');
      expect(response.body.data).toHaveProperty('fuelType');
      expect(response.body.data).toHaveProperty('ghgIntensityActual');
    });

    it('GET /api/v1/routes/:id should return 404 for non-existent route', async () => {
      const response = await request(app)
        .get('/api/v1/routes/INVALID')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('POST /api/v1/routes/:id/baseline should set route as baseline', async () => {
      const response = await request(app)
        .post('/api/v1/routes/R001/baseline')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('isBaseline', true);
    });
  });

  describe('Compliance API', () => {
    it('POST /api/v1/compliance/compute should calculate compliance balance', async () => {
      const payload = {
        shipId: 'S001',
        year: 2025,
        ghgIntensityActual: 91.0,
        fuelConsumptionTonnes: 5000,
      };

      const response = await request(app)
        .post('/api/v1/compliance/compute')
        .send(payload)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('cbGCO2eq');
      expect(response.body.data).toHaveProperty('complianceStatus');
    });

    it('POST /api/v1/compliance/compute should return 400 for missing fields', async () => {
      const invalidPayload = {
        shipId: 'S001',
        year: 2025,
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/v1/compliance/compute')
        .send(invalidPayload)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('GET /api/v1/compliance/cb should return compliance balance', async () => {
      const response = await request(app)
        .get('/api/v1/compliance/cb?shipId=S001&year=2025')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('shipId', 'S001');
      expect(response.body.data).toHaveProperty('year', 2025);
    });

    it('GET /api/v1/compliance/cb should return 400 for missing parameters', async () => {
      const response = await request(app)
        .get('/api/v1/compliance/cb?shipId=S001')
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('Banking API', () => {
    it('GET /api/v1/banking/records should return banking records', async () => {
      const response = await request(app)
        .get('/api/v1/banking/records?shipId=S001')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('count');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('GET /api/v1/banking/records should return 400 for missing shipId', async () => {
      const response = await request(app)
        .get('/api/v1/banking/records')
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('POST /api/v1/banking/bank should return 400 for missing fields', async () => {
      const invalidPayload = {
        shipId: 'S001',
        // Missing year
      };

      const response = await request(app)
        .post('/api/v1/banking/bank')
        .send(invalidPayload)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('Pooling API', () => {
    it('POST /api/v1/pools should return 400 for invalid payload', async () => {
      const invalidPayload = {
        year: 2025,
        shipIds: ['S001'], // Only 1 ship, need at least 2
      };

      const response = await request(app)
        .post('/api/v1/pools')
        .send(invalidPayload)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('POST /api/v1/pools should return 400 for missing fields', async () => {
      const invalidPayload = {
        shipIds: ['S001', 'S002'],
        // Missing year
      };

      const response = await request(app)
        .post('/api/v1/pools')
        .send(invalidPayload)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent endpoint', async () => {
      const response = await request(app)
        .get('/api/v1/nonexistent')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });

    it('should handle invalid JSON payload', async () => {
      await request(app)
        .post('/api/v1/compliance/compute')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);
    });
  });
});
