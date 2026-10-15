export interface ChannelResult {
  channel: 'whatsapp' | 'email' | 'panel';
  ok: boolean;
  // true ise bağlantı/geçici sorun (retry kuyruğuna girebilir); false ise kalıcı hata.
  retryable?: boolean;
  reason?: string;
}
