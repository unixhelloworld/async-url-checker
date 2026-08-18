import { useEffect } from 'react';
import { useJobsStore } from '../store/useJobsStore';
import { StatusBadge } from './StatusBadge';

export function JobList() {
  const jobs = useJobsStore((s) => s.jobs);
  const jobsLoading = useJobsStore((s) => s.jobsLoading);
  const jobsError = useJobsStore((s) => s.jobsError);
  const activeJobId = useJobsStore((s) => s.activeJobId);
  const loadJobs = useJobsStore((s) => s.loadJobs);
  const selectJob = useJobsStore((s) => s.selectJob);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  return (
    <div className="job-list">
      <div className="job-list-header">
        <h2>Задания</h2>
        <button type="button" className="secondary" onClick={() => void loadJobs()} disabled={jobsLoading}>
          Обновить
        </button>
      </div>

      {jobsError && <p className="error-text">{jobsError}</p>}
      {jobs.length === 0 && !jobsLoading && <p className="muted">Заданий пока нет</p>}

      <ul className="job-list-items">
        {jobs.map((job) => (
          <li key={job.id}>
            <button
              type="button"
              className={`job-list-item${job.id === activeJobId ? ' active' : ''}`}
              onClick={() => selectJob(job.id)}
            >
              <div className="job-list-item-row">
                <span className="job-id">{job.id.slice(0, 8)}</span>
                <StatusBadge status={job.status} />
              </div>
              <div className="job-list-item-row muted">
                <span>{new Date(job.createdAt).toLocaleString()}</span>
                <span>
                  {job.total} URL · ✓ {job.successCount} · ✕ {job.errorCount}
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
