import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError, AxiosInstance } from 'axios';
import { EvolutionApiError } from './evolution-api.error';
import {
  EvolutionConnectResponse,
  EvolutionConnectionStateResponse,
  EvolutionFetchInstanceItem,
  EvolutionSendTextResponse,
} from './evolution-api.types';

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 400;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Evolution API v2.3.7 için tek merkezi HTTP istemci. Uç yolları ve payload
 * şekilleri resmi kaynak koddan (evolution-foundation/evolution-api @ 2.3.7)
 * doğrulanmıştır — bkz. README "Evolution API Entegrasyonu" bölümü.
 */
@Injectable()
export class EvolutionService {
  private readonly logger = new Logger(EvolutionService.name);
  private readonly http: AxiosInstance;
  private readonly instanceName: string;
  private readonly webhookUrl: string;
  private readonly webhookToken: string;
  private readonly throttleMs: number;
  private lastSendAt = 0;
  // throttle() çağrılarını sıraya dizen zincir. Her çağrı, bir öncekinin
  // gerçekten bitmesini (lastSendAt'i güncellemesini) bekledikten sonra kendi
  // bekleme süresini hesaplar — böylece eşzamanlı sendText() çağrıları
  // lastSendAt'i aynı anda okuyup throttle'ı atlayamaz (TOCTOU'yu önler).
  private sendQueue: Promise<void> = Promise.resolve();

  constructor(private readonly configService: ConfigService) {
    const baseURL = this.configService.get<string>('EVOLUTION_API_URL');
    const apiKey = this.configService.get<string>('EVOLUTION_API_KEY');

    this.instanceName = this.configService.get<string>('EVOLUTION_INSTANCE_NAME', 'default');
    this.webhookUrl = this.configService.get<string>('EVOLUTION_WEBHOOK_URL', '');
    this.webhookToken = this.configService.get<string>('EVOLUTION_WEBHOOK_TOKEN', '');
    this.throttleMs = this.configService.get<number>('WHATSAPP_MESSAGE_THROTTLE_MS', 3000);

    this.http = axios.create({
      baseURL,
      timeout: REQUEST_TIMEOUT_MS,
      headers: { apikey: apiKey },
    });
  }

  getInstanceName(): string {
    return this.instanceName;
  }

  private webhookEventsConfig() {
    return {
      enabled: true,
      url: this.webhookUrl,
      events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE', 'MESSAGES_UPDATE'],
      headers: { 'X-Webhook-Token': this.webhookToken },
      byEvents: false,
      base64: true,
    };
  }

  async createInstance(): Promise<EvolutionConnectResponse> {
    return this.request<EvolutionConnectResponse>('post', '/instance/create', {
      instanceName: this.instanceName,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS',
      webhook: this.webhookEventsConfig(),
    });
  }

  async setWebhook(): Promise<void> {
    await this.request(
      'post',
      `/webhook/set/${this.instanceName}`,
      { webhook: this.webhookEventsConfig() },
    );
  }

  async connect(): Promise<EvolutionConnectResponse> {
    return this.request<EvolutionConnectResponse>(
      'get',
      `/instance/connect/${this.instanceName}`,
    );
  }

  async getConnectionState(): Promise<EvolutionConnectionStateResponse> {
    return this.request<EvolutionConnectionStateResponse>(
      'get',
      `/instance/connectionState/${this.instanceName}`,
    );
  }

  async restartInstance(): Promise<void> {
    await this.request('post', `/instance/restart/${this.instanceName}`);
  }

  async logout(): Promise<void> {
    await this.request('delete', `/instance/logout/${this.instanceName}`);
  }

  async fetchInstanceDetails(): Promise<EvolutionFetchInstanceItem | null> {
    const response = await this.request<EvolutionFetchInstanceItem[]>(
      'get',
      `/instance/fetchInstances?instanceName=${encodeURIComponent(this.instanceName)}`,
    );
    return Array.isArray(response) ? (response[0] ?? null) : null;
  }

  /**
   * Metin mesajı gönderir. Tüm giden WhatsApp trafiği (bildirim + webhook
   * yanıtları) bu metottan geçtiği için throttle burada tek noktadan uygulanır.
   */
  async sendText(number: string, text: string): Promise<{ messageId: string | null }> {
    await this.throttle();

    const response = await this.request<EvolutionSendTextResponse>(
      'post',
      `/message/sendText/${this.instanceName}`,
      { number, text },
    );

    return { messageId: response?.key?.id ?? null };
  }

  private throttle(): Promise<void> {
    // Bu çağrıyı kuyruğun sonuna ekle; kendi sırası gelmeden (önceki tüm
    // throttle() çağrıları tamamlanmadan) çalışmaz. `.catch` ile zincirin,
    // bir önceki halka reddedilse bile kopmadan devam etmesi garanti edilir.
    const scheduled = this.sendQueue.then(() => this.waitForThrottleSlot());
    this.sendQueue = scheduled.catch(() => undefined);
    return scheduled;
  }

  private async waitForThrottleSlot(): Promise<void> {
    const elapsed = Date.now() - this.lastSendAt;
    if (elapsed < this.throttleMs) {
      await sleep(this.throttleMs - elapsed);
    }
    this.lastSendAt = Date.now();
  }

  private async request<T>(
    method: 'get' | 'post' | 'delete',
    url: string,
    data?: unknown,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
      try {
        const response = await this.http.request<T>({ method, url, data });
        return response.data;
      } catch (error) {
        lastError = error;
        const evolutionError = this.toEvolutionError(error);

        if (!evolutionError.isConnectionError || attempt === MAX_RETRY_ATTEMPTS) {
          throw evolutionError;
        }

        const delay = RETRY_BASE_DELAY_MS * 2 ** (attempt - 1);
        this.logger.warn(
          `Evolution API isteği başarısız (deneme ${attempt}/${MAX_RETRY_ATTEMPTS}), ${delay}ms sonra tekrar denenecek: ${evolutionError.message}`,
        );
        await sleep(delay);
      }
    }

    throw this.toEvolutionError(lastError);
  }

  private toEvolutionError(error: unknown): EvolutionApiError {
    if (error instanceof EvolutionApiError) {
      return error;
    }

    const axiosError = error as AxiosError;
    const statusCode = axiosError?.response?.status;

    if (statusCode && statusCode >= 400 && statusCode < 500) {
      const message =
        (axiosError.response?.data as { message?: string })?.message ??
        axiosError.message ??
        'Evolution API isteği reddedildi.';
      return new EvolutionApiError(String(message), false, statusCode);
    }

    // Ağ hatası, timeout ya da 5xx: bağlantı sorunu olarak kabul et, tekrar denenebilir.
    const message = axiosError?.message ?? 'Evolution API adresine ulaşılamadı.';
    return new EvolutionApiError(message, true, statusCode);
  }
}
