import type { JobStatus, UrlStatus } from '../types';

const LABELS: Record<JobStatus | UrlStatus, string> = {
  pending: 'Ожидание',
  in_progress: 'В процессе',
  completed: 'Завершено',
  success: 'Успешно',
  error: 'Ошибка',
  cancelled: 'Отменено',
  failed: 'Сбой',
};

interface StatusBadgeProps {
  status: JobStatus | UrlStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>;
}
