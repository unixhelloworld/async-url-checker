import cors from 'cors';
import express, { Express } from 'express';
import { jobsRouter } from './jobs/jobs.routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/jobs', jobsRouter);

  app.use(errorHandler);

  return app;
}
