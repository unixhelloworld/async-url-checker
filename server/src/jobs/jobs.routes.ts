import { Router, Request, Response } from 'express';
import { ValidationError, cancelJob, createJob, getJobDetail, listJobs, validateUrls } from './jobs.service';

export const jobsRouter = Router();

jobsRouter.post('/', (req: Request, res: Response) => {
  try {
    const urls = validateUrls(req.body?.urls);
    const job = createJob(urls);
    res.status(201).json({ jobId: job.id });
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  }
});

jobsRouter.get('/', (_req: Request, res: Response) => {
  res.json(listJobs());
});

jobsRouter.get('/:id', (req: Request, res: Response) => {
  const job = getJobDetail(req.params.id);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }
  res.json(job);
});

jobsRouter.delete('/:id', (req: Request, res: Response) => {
  const result = cancelJob(req.params.id);

  if (result === 'not_found') {
    res.status(404).json({ error: 'Job not found' });
    return;
  }
  if (result === 'already_final') {
    res.status(409).json({ error: 'Job has already finished and cannot be cancelled' });
    return;
  }

  res.status(200).json(getJobDetail(req.params.id));
});
