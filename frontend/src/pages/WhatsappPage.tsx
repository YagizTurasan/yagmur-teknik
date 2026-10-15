import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { RefreshIcon } from '../components/ui/icons';
import {
  useWhatsappConnect,
  useWhatsappDisconnect,
  useWhatsappQr,
  useWhatsappReconnect,
  useWhatsappStatus,
} from '../hooks/useWhatsapp';
import { useToast } from '../components/ui/ToastProvider';
import { extractErrorMessage } from '../lib/api-client';
import { formatDateTime } from '../lib/format';
import type { WhatsappQrResponse } from '../types';

const STATE_CONFIG = {
  connected: { color: 'bg-success', text: 'text-success', label: 'Bağlı' },
  connecting: { color: 'bg-warning', text: 'text-warning', label: 'Bağlanıyor' },
  disconnected: { color: 'bg-error', text: 'text-error', label: 'Bağlı değil' },
};

function qrImageSrc(base64: string): string {
  return base64.startsWith('data:') ? base64 : `data:image/png;base64,${base64}`;
}

export function WhatsappPage() {
  const [qr, setQr] = useState<WhatsappQrResponse | null>(null);
  const [renderedQr, setRenderedQr] = useState<string | null>(null);
  const status = useWhatsappStatus({ pollMs: 5000 });
  const connect = useWhatsappConnect();
  const qrRefresh = useWhatsappQr();
  const disconnect = useWhatsappDisconnect();
  const reconnect = useWhatsappReconnect();
  const { showSuccess, showError } = useToast();

  const state = status.data?.state ?? 'disconnected';
  const config = STATE_CONFIG[state];

  const handleConnect = async () => {
    try {
      const result = await connect.mutateAsync();
      setQr(result);
    } catch (err) {
      showError(extractErrorMessage(err, 'Bağlantı başlatılamadı.'));
    }
  };

  const handleRefreshQr = async () => {
    try {
      const result = await qrRefresh.mutateAsync();
      setQr(result);
    } catch (err) {
      showError(extractErrorMessage(err, 'QR kod yenilenemedi.'));
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnect.mutateAsync();
      setQr(null);
      showSuccess('WhatsApp bağlantısı kesildi.');
    } catch (err) {
      showError(extractErrorMessage(err, 'Bağlantı kesilemedi.'));
    }
  };

  const handleReconnect = async () => {
    try {
      const result = await reconnect.mutateAsync();
      setQr(result);
    } catch (err) {
      showError(extractErrorMessage(err, 'Yeniden bağlanılamadı.'));
    }
  };

  const qrcode = qr?.qrcode;

  // Evolution API'nin döndürdüğü hazır PNG mavi tonlarda geliyor ve bazı telefon
  // kameralarında düşük kontrast nedeniyle okunmuyor. Ham QR veri metni (qrcode.code)
  // mevcutsa, saf siyah/beyaz (maksimum kontrast) bir QR'ı burada kendimiz üretiyoruz.
  useEffect(() => {
    if (!qrcode?.code) {
      setRenderedQr(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(qrcode.code, {
      color: { dark: '#000000', light: '#ffffff' },
      margin: 2,
      width: 320,
    })
      .then((dataUrl: string) => {
        if (!cancelled) setRenderedQr(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setRenderedQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrcode?.code]);

  const qrImage = renderedQr ?? (qrcode?.base64 ? qrImageSrc(qrcode.base64) : null);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold text-text">WhatsApp Bağlantısı</h1>
        <p className="text-sm text-text-muted">WhatsApp hattınızı yönetin.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Durum</CardTitle>
          </CardHeader>
          <CardBody className="flex flex-col gap-4">
            {status.isLoading ? (
              <Skeleton className="h-16" />
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${config.color}`} />
                  <span className={`text-sm font-bold ${config.text}`}>{config.label}</span>
                </div>
                {status.data?.connectedNumber && (
                  <p className="text-sm text-text-muted">Bağlı numara: {status.data.connectedNumber}</p>
                )}
                {status.data?.lastError && (
                  <p className="rounded-xl bg-error-bg px-3 py-2 text-xs font-medium text-error">
                    {status.data.lastError}
                  </p>
                )}
                {(status.data?.reconnectAttempts ?? 0) > 0 && (
                  <p className="text-xs text-text-subtle">
                    Yeniden bağlanma denemesi: {status.data?.reconnectAttempts}
                  </p>
                )}
                <p className="text-xs text-text-subtle">
                  Son kontrol: {formatDateTime(status.data?.lastCheckedAt)}
                </p>

                <div className="flex flex-wrap gap-2">
                  {state === 'disconnected' && (
                    <Button onClick={handleConnect} isLoading={connect.isPending}>
                      Bağlan
                    </Button>
                  )}
                  {state === 'connecting' && (
                    <Button variant="secondary" onClick={handleReconnect} isLoading={reconnect.isPending}>
                      Yeniden dene
                    </Button>
                  )}
                  {state === 'connected' && (
                    <Button variant="danger" onClick={handleDisconnect} isLoading={disconnect.isPending}>
                      Bağlantıyı kes
                    </Button>
                  )}
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>QR kod ile bağlan</CardTitle>
            {qrImage && (
              <button
                type="button"
                onClick={handleRefreshQr}
                disabled={qrRefresh.isPending}
                aria-label="QR kodu yenile"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-surface-hover hover:text-text"
              >
                <RefreshIcon className={`h-4 w-4 ${qrRefresh.isPending ? 'animate-spin' : ''}`} />
              </button>
            )}
          </CardHeader>
          <CardBody className="flex flex-col items-center gap-4">
            {state === 'connected' ? (
              <p className="py-8 text-center text-sm text-text-muted">
                WhatsApp zaten bağlı, QR koda gerek yok.
              </p>
            ) : qrImage ? (
              <>
                <img
                  src={qrImage}
                  alt="WhatsApp QR kodu"
                  className="h-56 w-56 rounded-xl border border-border bg-white p-2"
                />
                <ol className="list-inside list-decimal space-y-1 text-sm text-text-muted">
                  <li>Telefonunuzda WhatsApp'ı açın.</li>
                  <li>Ayarlar → Bağlı cihazlar → Cihaz bağla yolunu izleyin.</li>
                  <li>Bu QR kodu telefonunuzla okutun.</li>
                </ol>
              </>
            ) : qrcode?.pairingCode ? (
              <div className="text-center">
                <p className="text-sm text-text-muted">Eşleştirme kodu:</p>
                <p className="mt-2 text-2xl font-bold tracking-widest text-text">{qrcode.pairingCode}</p>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-text-muted">
                {state === 'disconnected'
                  ? 'Başlamak için "Bağlan" düğmesine tıklayın, QR kod burada görünecek.'
                  : 'QR kod bekleniyor. Görünmüyorsa "Yeniden dene" düğmesine tıklayın.'}
              </p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
