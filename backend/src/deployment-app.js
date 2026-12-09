import express from 'express';
import campusApi from './app.js';
import { initializeApi } from './config/api-runtime.js';

export function createDeploymentApp(initialize = initializeApi) {
  const app = express();
  app.disable('x-powered-by');
  app.use(async (req, res, next) => {
    try {
      await initialize();
      next();
    } catch (error) {
      console.error('API initialization failed:', error.name);
      res.status(503).json({ error: { message: 'API şu anda kullanılamıyor. Lütfen tekrar deneyin.' } });
    }
  });
  app.use('/api', campusApi);
  return app;
}

export default createDeploymentApp();
