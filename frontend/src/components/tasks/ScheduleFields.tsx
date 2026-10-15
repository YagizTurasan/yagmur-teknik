import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { getNextRuns, simpleConfigToCron, WEEKDAY_LABELS, type ScheduleMode } from '../../lib/cron';
import { formatDateTime } from '../../lib/format';
import type { ScheduleInput } from '../../hooks/useTasks';

interface ScheduleFieldsProps {
  value: ScheduleInput;
  onChange: (value: ScheduleInput) => void;
}

type SchedulingKind = 'simple' | 'advanced';

export function ScheduleFields({ value, onChange }: ScheduleFieldsProps) {
  const [kind, setKind] = useState<SchedulingKind>(value.cron_expression ? 'advanced' : 'simple');

  const mode = value.simple_config?.mode ?? 'daily';
  const hour = value.simple_config?.hour ?? 9;
  const minute = value.simple_config?.minute ?? 0;
  const weekday = value.simple_config?.weekday ?? 1;
  const day = value.simple_config?.day ?? 1;
  const timezone = value.timezone ?? 'Europe/Istanbul';

  const setSimple = (patch: Partial<NonNullable<ScheduleInput['simple_config']>>) => {
    onChange({
      timezone,
      simple_config: { mode, hour, minute, weekday, day, ...patch },
      cron_expression: undefined,
    });
  };

  const switchKind = (next: SchedulingKind) => {
    setKind(next);
    if (next === 'simple') {
      onChange({ timezone, simple_config: { mode, hour, minute, weekday, day }, cron_expression: undefined });
    } else {
      onChange({ timezone, cron_expression: value.cron_expression ?? '0 9 * * *', simple_config: undefined });
    }
  };

  const effectiveCron = useMemo(() => {
    if (kind === 'advanced') return value.cron_expression ?? '';
    return simpleConfigToCron({ mode, hour, minute, weekday, day });
  }, [kind, value.cron_expression, mode, hour, minute, weekday, day]);

  const preview = useMemo(() => {
    if (!effectiveCron.trim()) return { runs: [] as Date[], error: null as string | null };
    try {
      return { runs: getNextRuns(effectiveCron, timezone, 3), error: null };
    } catch {
      return { runs: [], error: 'Geçersiz cron ifadesi.' };
    }
  }, [effectiveCron, timezone]);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-sunken p-4">
      <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
        {(['simple', 'advanced'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => switchKind(k)}
            className={clsx(
              'flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
              kind === k ? 'bg-accent-600 text-white' : 'text-text-muted hover:bg-surface-hover',
            )}
          >
            {k === 'simple' ? 'Basit' : 'Gelişmiş (cron)'}
          </button>
        ))}
      </div>

      {kind === 'simple' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Tekrar"
            value={mode}
            onChange={(e) => setSimple({ mode: e.target.value as ScheduleMode })}
          >
            <option value="daily">Günlük</option>
            <option value="weekly">Haftalık</option>
            <option value="monthly">Aylık</option>
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Saat"
              type="number"
              min={0}
              max={23}
              value={hour}
              onChange={(e) => setSimple({ hour: Number(e.target.value) })}
            />
            <Input
              label="Dakika"
              type="number"
              min={0}
              max={59}
              value={minute}
              onChange={(e) => setSimple({ minute: Number(e.target.value) })}
            />
          </div>

          {mode === 'weekly' && (
            <Select
              label="Haftanın günü"
              value={weekday}
              onChange={(e) => setSimple({ weekday: Number(e.target.value) })}
            >
              {WEEKDAY_LABELS.map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </Select>
          )}

          {mode === 'monthly' && (
            <Select
              label="Ayın günü"
              value={day}
              onChange={(e) => setSimple({ day: Number(e.target.value) })}
              hint="En fazla 28 (her ayda geçerli olması için)."
            >
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          )}
        </div>
      ) : (
        <Input
          label="Cron ifadesi"
          placeholder="0 9 15 * *"
          value={value.cron_expression ?? ''}
          onChange={(e) => onChange({ timezone, cron_expression: e.target.value, simple_config: undefined })}
          hint="Standart 5 alanlı cron biçimi: dakika saat gün ay haftanın-günü"
        />
      )}

      <Input
        label="Saat dilimi"
        value={timezone}
        onChange={(e) =>
          onChange(
            kind === 'simple'
              ? { timezone: e.target.value, simple_config: { mode, hour, minute, weekday, day } }
              : { timezone: e.target.value, cron_expression: value.cron_expression },
          )
        }
      />

      <div className="rounded-xl border border-border bg-surface p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Sonraki 3 çalışma</p>
        {preview.error ? (
          <p className="mt-1.5 text-sm font-medium text-error">{preview.error}</p>
        ) : preview.runs.length === 0 ? (
          <p className="mt-1.5 text-sm text-text-muted">—</p>
        ) : (
          <ul className="mt-1.5 flex flex-col gap-1">
            {preview.runs.map((run, i) => (
              <li key={i} className="text-sm text-text">
                {formatDateTime(run.toISOString())}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
