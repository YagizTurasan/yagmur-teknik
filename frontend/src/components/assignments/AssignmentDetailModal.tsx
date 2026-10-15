import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Skeleton } from '../ui/Skeleton';
import { useAssignmentDetail } from '../../hooks/useAssignments';
import { formatDateTime } from '../../lib/format';

interface AssignmentDetailModalProps {
  shortCode: string | null;
  onClose: () => void;
}

export function AssignmentDetailModal({ shortCode, onClose }: AssignmentDetailModalProps) {
  const assignment = useAssignmentDetail(shortCode ?? undefined);
  const a = assignment.data;

  return (
    <Modal isOpen={Boolean(shortCode)} onClose={onClose} title={shortCode ? `Gönderim: ${shortCode}` : ''}>
      {assignment.isLoading || !a ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-text">{a.employee?.fullName}</span>
            <StatusBadge status={a.status} />
          </div>
          <p className="text-text-muted">{a.task?.title}</p>
          <dl className="grid grid-cols-2 gap-y-1.5 rounded-xl bg-surface-sunken p-3">
            <dt className="text-text-subtle">Gönderildi</dt>
            <dd className="text-text">{formatDateTime(a.sentAt)}</dd>
            <dt className="text-text-subtle">Tamamlandı</dt>
            <dd className="text-text">{formatDateTime(a.completedAt)}</dd>
          </dl>
          {a.confirmationText && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Onay metni</p>
              <p className="mt-1 rounded-xl bg-surface-sunken p-3 text-text">{a.confirmationText}</p>
            </div>
          )}
          {a.failureReason && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Hata nedeni</p>
              <p className="mt-1 rounded-xl bg-error-bg p-3 text-error">{a.failureReason}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
