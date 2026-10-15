import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmployeesIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/ui/icons';
import { EmployeeFormModal } from '../components/employees/EmployeeFormModal';
import { useDeactivateEmployee, useEmployees } from '../hooks/useEmployees';
import { useToast } from '../components/ui/ToastProvider';
import { extractErrorMessage } from '../lib/api-client';
import { formatPhone } from '../lib/format';
import type { Employee } from '../types';
import clsx from 'clsx';

type FilterTab = 'active' | 'inactive' | 'all';

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'active', label: 'Aktif' },
  { key: 'inactive', label: 'Pasif' },
  { key: 'all', label: 'Hepsi' },
];

export function EmployeesPage() {
  const [tab, setTab] = useState<FilterTab>('active');
  const [search, setSearch] = useState('');
  const [formEmployee, setFormEmployee] = useState<Employee | null | undefined>(undefined);
  const [deactivateTarget, setDeactivateTarget] = useState<Employee | null>(null);

  const employees = useEmployees(tab);
  const deactivate = useDeactivateEmployee();
  const { showSuccess, showError } = useToast();

  const filtered = useMemo(() => {
    if (!employees.data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return employees.data;
    return employees.data.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.phone.includes(q) ||
        (e.email ?? '').toLowerCase().includes(q),
    );
  }, [employees.data, search]);

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      showSuccess(`${deactivateTarget.fullName} pasife alındı.`);
      setDeactivateTarget(null);
    } catch (err) {
      showError(extractErrorMessage(err, 'Çalışan pasife alınamadı.'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-text">Çalışanlar</h1>
          <p className="text-sm text-text-muted">Görev alıcılarını yönetin.</p>
        </div>
        <Button onClick={() => setFormEmployee(null)}>
          <PlusIcon className="h-4 w-4" />
          Yeni çalışan
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={clsx(
                'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
                tab === t.key ? 'bg-accent-600 text-white' : 'text-text-muted hover:bg-surface-hover',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          placeholder="Ad, telefon veya e-posta ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          trailing={<SearchIcon className="h-4 w-4" />}
          className="sm:w-72"
        />
      </div>

      {employees.isLoading ? (
        <ListSkeleton />
      ) : employees.isError ? (
        <ErrorState onRetry={() => employees.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<EmployeesIcon className="h-10 w-10" />}
          title={search ? 'Aramayla eşleşen çalışan yok' : 'Henüz çalışan yok'}
          description={search ? 'Farklı bir arama deneyin.' : 'İlk çalışanı ekleyerek başlayın.'}
          action={
            !search && (
              <Button size="sm" onClick={() => setFormEmployee(null)}>
                İlk çalışanı ekle
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-text-subtle">
                <th className="px-5 py-3">Ad Soyad</th>
                <th className="px-5 py-3">Telefon</th>
                <th className="px-5 py-3">E-posta</th>
                <th className="px-5 py-3">Durum</th>
                <th className="px-5 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((employee) => (
                <tr key={employee.id} className="hover:bg-surface-hover">
                  <td className="px-5 py-3 font-semibold text-text">{employee.fullName}</td>
                  <td className="px-5 py-3 text-text-muted">{formatPhone(employee.phone)}</td>
                  <td className="px-5 py-3 text-text-muted">{employee.email ?? '—'}</td>
                  <td className="px-5 py-3">
                    <Badge variant={employee.isActive ? 'success' : 'neutral'}>
                      {employee.isActive ? 'Aktif' : 'Pasif'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setFormEmployee(employee)}
                        aria-label="Düzenle"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-surface-sunken hover:text-text"
                      >
                        <EditIcon className="h-4 w-4" />
                      </button>
                      {employee.isActive && (
                        <button
                          type="button"
                          onClick={() => setDeactivateTarget(employee)}
                          aria-label="Pasife al"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-error-bg hover:text-error"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <EmployeeFormModal
        isOpen={formEmployee !== undefined}
        onClose={() => setFormEmployee(undefined)}
        employee={formEmployee}
      />

      <ConfirmDialog
        isOpen={Boolean(deactivateTarget)}
        title="Çalışanı pasife al"
        message={`"${deactivateTarget?.fullName}" pasife alınacak. Geçmiş görevleri etkilenmez, ama yeni görevlerde alıcı olarak görünmez. Devam edilsin mi?`}
        confirmLabel="Pasife al"
        variant="danger"
        isLoading={deactivate.isPending}
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
