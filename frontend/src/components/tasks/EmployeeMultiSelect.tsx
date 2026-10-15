import { useMemo, useState } from 'react';
import { Input } from '../ui/Input';
import { SearchIcon } from '../ui/icons';
import { useEmployees } from '../../hooks/useEmployees';
import { formatPhone } from '../../lib/format';

interface EmployeeMultiSelectProps {
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}

export function EmployeeMultiSelect({ value, onChange, error }: EmployeeMultiSelectProps) {
  const [search, setSearch] = useState('');
  const employees = useEmployees('active');

  const filtered = useMemo(() => {
    if (!employees.data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return employees.data;
    return employees.data.filter((e) => e.fullName.toLowerCase().includes(q) || e.phone.includes(q));
  }, [employees.data, search]);

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-text">Alıcılar</label>
      <Input
        placeholder="Çalışan ara..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        trailing={<SearchIcon className="h-4 w-4" />}
      />
      <div className="max-h-52 overflow-y-auto rounded-xl border border-border">
        {employees.isLoading ? (
          <p className="p-3 text-sm text-text-muted">Yükleniyor...</p>
        ) : filtered.length === 0 ? (
          <p className="p-3 text-sm text-text-muted">Eşleşen aktif çalışan yok.</p>
        ) : (
          filtered.map((employee) => (
            <label
              key={employee.id}
              className="flex cursor-pointer items-center gap-2.5 border-b border-border px-3 py-2 last:border-b-0 hover:bg-surface-hover"
            >
              <input
                type="checkbox"
                checked={value.includes(employee.id)}
                onChange={() => toggle(employee.id)}
                className="h-4 w-4 shrink-0 rounded border-border text-accent-600 focus-visible:ring-2 focus-visible:ring-accent-500"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-text">{employee.fullName}</span>
                <span className="block truncate text-xs text-text-subtle">{formatPhone(employee.phone)}</span>
              </span>
            </label>
          ))
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-subtle">{value.length} çalışan seçildi</span>
        {error && <span className="text-xs font-medium text-error">{error}</span>}
      </div>
    </div>
  );
}
