import { useJobsStore } from '../store/useJobsStore';
import type { JobStatus } from '../types';
import { StatusBadge } from './StatusBadge';

const TERMINAL_STATUSES = new Set<JobStatus>(['completed', 'cancelled', 'failed']);

export function JobDetail() {
  const activeJobId = useJobsStore((s) => s.activeJobId);
  const activeJob = useJobsStore((s) => s.activeJob);
  const activeJobLoading = useJobsStore((s) => s.activeJobLoading);
  const activeJobError = useJobsStore((s) => s.activeJobError);
  const cancelling = useJobsStore((s) => s.cancelling);
  const cancelActiveJob = useJobsStore((s) => s.cancelActiveJob);

  if (!activeJobId) {
    return (
      <div className="job-detail empty">
        <p className="muted">Выберите задание из списка или создайте новое.</p>
      </div>
    );
  }

  if (activeJobLoading && !activeJob) {
    return (
      <div className="job-detail">
        <p className="muted">Загрузка…</p>
      </div>
    );
  }

  if (activeJobError && !activeJob) {
    return (
      <div className="job-detail">
        <p className="error-text">{activeJobError}</p>
      </div>
    );
  }

  if (!activeJob) return null;

  const canCancel = !TERMINAL_STATUSES.has(activeJob.status);

  return (
    <div className="job-detail">
      <div className="job-detail-header">
        <div>
          <h2>Задание {activeJob.id.slice(0, 8)}</h2>
          <p className="muted">{new Date(activeJob.createdAt).toLocaleString()}</p>
        </div>
        <div className="job-detail-header-right">
          <StatusBadge status={activeJob.status} />
          <button type="button" onClick={() => void cancelActiveJob()} disabled={!canCancel || cancelling}>
            {cancelling ? 'Отмена…' : 'Отменить задание'}
          </button>
        </div>
      </div>

      <p className="progress">
        Обработано {activeJob.progress.processed} из {activeJob.progress.total}
      </p>

      {activeJobError && <p className="error-text">{activeJobError}</p>}

      <div className="url-table-wrapper">
        <table className="url-table">
          <thead>
            <tr>
              <th>URL</th>
              <th>Статус</th>
              <th>HTTP</th>
              <th>Ошибка</th>
              <th>Длительность</th>
            </tr>
          </thead>
          <tbody>
            {activeJob.urls.map((u, index) => (
              <tr key={`${u.url}-${index}`}>
                <td className="url-cell" title={u.url}>
                  {u.url}
                </td>
                <td>
                  <StatusBadge status={u.status} />
                </td>
                <td>{u.httpStatus ?? '-'}</td>
                <td className={u.error ? 'error-cell' : undefined} title={u.error}>
                  {u.error ?? '-'}
                </td>
                <td>{u.durationMs !== undefined ? `${(u.durationMs / 1000).toFixed(1)} с` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
