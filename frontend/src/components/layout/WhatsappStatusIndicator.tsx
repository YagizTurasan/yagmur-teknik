import { Link } from 'react-router-dom';
import { useWhatsappStatus } from '../../hooks/useWhatsapp';

const STATE_CONFIG = {
  connected: { color: 'bg-success', label: 'WhatsApp bağlı' },
  connecting: { color: 'bg-warning', label: 'WhatsApp bağlanıyor' },
  disconnected: { color: 'bg-error', label: 'WhatsApp bağlı değil' },
};

export function WhatsappStatusIndicator() {
  const { data } = useWhatsappStatus();
  const config = STATE_CONFIG[data?.state ?? 'disconnected'];

  return (
    <Link
      to="/whatsapp"
      title={config.label}
      className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-muted hover:bg-surface-hover"
    >
      <span className={`h-2 w-2 rounded-full ${config.color}`} aria-hidden />
      <span className="hidden sm:inline">{config.label}</span>
    </Link>
  );
}
