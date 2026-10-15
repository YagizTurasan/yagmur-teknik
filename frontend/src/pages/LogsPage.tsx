import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { LogsIcon, SearchIcon } from '../components/ui/icons';
import { useSystemLogContexts, useSystemLogs, type SystemLogsFilter } from '../hooks/useSystemLogs';
import { formatDateTime } from '../lib/format';
import type { SystemLogEntry, SystemLogLevel } from '../types';

const LEVEL_OPTIONS: { value: SystemLogLevel; label: string }[] = [
  { value: 'error', label: 'Hata' },
  { value: 'warn', label: 'Uyarı' },
  { value: 'info', label: 'Bilgi' },
  { value: 'debug', label: 'Debug' },
  { value: 'verbose', label: 'Ayrıntılı' },
];

const LEVEL_BADGE: Record<SystemLogLevel, { label: string; variant: 'error' | 'warning' | 'info' | 'neutral' }> = {
  error: { label: 'Hata', variant: 'error' },
  warn: { label: 'Uyarı', variant: 'warning' },
  info: { label: 'Bilgi', variant: 'info' },
  debug: { label: 'Debug', variant: 'neutral' },
  verbose: { label: 'Ayrıntılı', variant: 'neutral' },
};

export function LogsPage() {
  const [filter, setFilter] = useState<SystemLogsFilter>({ page: 1, limit: 50 });
  const [searchInput, setSearchInput] = useState('');
  const [selectedLog, setSelectedLog] = useState<SystemLogEntry | null>(null);

  const contexts = useSystemLogContexts();
  const logs = useSystemLogs(filter);

  const updateFilter = (patch: Partial<SystemLogsFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch, page: 1 }));
  };

  const totalPages = logs.data ? Math.max(1, Math.ceil(logs.data.total / (filter.limit ?? 50))) : 1;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold text-text">Loglar</h1>
        <p className="text-sm text-text-muted">
          Sistemde olan biteni burada görebilirsiniz — container yeniden başlasa/silinse bile kaybolmaz.
        </p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Seviye"
            value={filter.level ?? ''}
            onChange={(e) => updateFilter({ level: (e.target.value || undefined) as SystemLogLevel | undefined })}
          >
            <option value="">Hepsi</option>
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Select
            label="Kaynak"
            value={filter.context ?? ''}
            onChange={(e) => updateFilter({ context: e.target.value || undefined })}
          >
            <option value="">Hepsi</option>
            {contexts.data?.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2 lg:col-span-2">
            <Input
              label="Ara"
              placeholder="Mesaj içinde ara..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') updateFilter({ search: searchInput || undefined });
              }}
              trailing={
                <button
                  type="button"
                  onClick={() => updateFilter({ search: searchInput || undefined })}
                  aria-label="Ara"
                >
                  <SearchIcon className="h-4 w-4" />
                </button>
              }
            />
          </div>
        </div>
      </Card>

      {logs.isLoading ? (
        <ListSkeleton />
      ) : logs.isError ? (
        <ErrorState onRetry={() => logs.refetch()} />
      ) : !logs.data || logs.data.items.length === 0 ? (
        <EmptyState icon={<LogsIcon className="h-10 w-10" />} title="Kayıt bulunamadı" />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
                  <th className="px-5 py-3">Zaman</th>
                  <th className="px-5 py-3">Seviye</th>
                  <th className="px-5 py-3">Kaynak</th>
                  <th className="px-5 py-3">Mesaj</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.data.items.map((entry) => (
                  <tr
                    key={entry.id}
                    className="cursor-pointer hover:bg-surface-hover"
                    onClick={() => setSelectedLog(entry)}
                  >
                    <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={LEVEL_BADGE[entry.level].variant}>
                        {LEVEL_BADGE[entry.level].label}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-text-muted">
                      {entry.context}
                    </td>
                    <td className="px-5 py-3 text-text">
                      <span className="line-clamp-1">{entry.message}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="flex items-center justify-between">
            <span className="text-sm text-text-muted">
              Toplam {logs.data.total} kayıt · Sayfa {filter.page ?? 1}/{totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={(filter.page ?? 1) <= 1}
                onClick={() => setFilter((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
              >
                Önceki
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={(filter.page ?? 1) >= totalPages}
                onClick={() => setFilter((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
              >
                Sonraki
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? `${selectedLog.context} · ${formatDateTime(selectedLog.createdAt)}` : ''}
      >
        {selectedLog && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant={LEVEL_BADGE[selectedLog.level].variant}>
                {LEVEL_BADGE[selectedLog.level].label}
              </Badge>
            </div>
            <p className="whitespace-pre-wrap rounded-xl bg-surface-sunken p-3 text-text">
              {selectedLog.message}
            </p>
            {selectedLog.meta && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-subtle">
                  Ek bilgi
                </p>
                <pre className="overflow-x-auto rounded-xl bg-surface-sunken p-3 font-mono text-xs text-text-muted">
                  {JSON.stringify(selectedLog.meta, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
