import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EvolutionService } from './evolution.service';
import { EvolutionApiError } from './evolution-api.error';
import { WhatsappStatus } from './entities/whatsapp-status.entity';
import { WhatsappConnectionState } from './enums/whatsapp-connection-state.enum';
import { EvolutionConnectResponse, EvolutionConnectionState } from './evolution-api.types';

const RECONNECT_BASE_DELAY_SECONDS = 10;
const RECONNECT_MAX_DELAY_SECONDS = 300;

@Injectable()
export class WhatsappConnectionService implements OnModuleInit {
  private readonly logger = new Logger(WhatsappConnectionService.name);
  private nextReconnectAllowedAt: Date | null = null;

  constructor(
    @InjectRepository(WhatsappStatus)
    private readonly statusRepository: Repository<WhatsappStatus>,
    private readonly evolutionService: EvolutionService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureInstanceAndWebhook();
      this.logger.log('WhatsApp instance/webhook hazırlığı tamamlandı.');
    } catch (error) {
      this.logger.error(
        `WhatsApp instance hazırlığı başarısız (Evolution API henüz hazır olmayabilir): ${(error as Error).message}. ` +
          'POST /whatsapp/connect ile manuel deneyebilirsiniz.',
      );
    }
  }

  private async ensureInstanceAndWebhook(): Promise<void> {
    const state = await this.fetchLiveState();

    if (!state) {
      await this.evolutionService.createInstance();
    } else {
      // Instance zaten var: webhook'u idempotent şekilde (yeniden) ayarla,
      // .env'deki webhook URL/token değişmiş olsa bile güncel kalsın.
      await this.evolutionService.setWebhook();
    }

    await this.refreshStatusFromEvolution();
  }

  /**
   * connectionState çağırır. Evolution'ın instanceExistsGuard'ı, instance
   * hiç yoksa bu uçta 404 döner (kaynak kodda doğrulandı) — bu durumu
   * "instance yok" olarak yorumlarız, hata olarak değil.
   */
  private async fetchLiveState(): Promise<EvolutionConnectionState> {
    try {
      const response = await this.evolutionService.getConnectionState();
      return response?.instance?.state;
    } catch (error) {
      if (error instanceof EvolutionApiError && error.statusCode === 404) {
        return undefined;
      }
      throw error;
    }
  }

  async connect(): Promise<{ state: WhatsappConnectionState; qrcode: unknown }> {
    const response = await this.evolutionService.connect();
    await this.refreshStatusFromEvolution();
    const status = await this.getStatusRow();
    return { state: status.state, qrcode: this.extractQrCode(response) };
  }

  /**
   * Evolution'ın GET /instance/connect yanıtı duruma göre iki farklı şekil
   * alır: state "close" iken az önce oluşturulmuş `{ qrcode: {...} }`, state
   * zaten "connecting" iken ise doğrudan qrCode nesnesinin kendisi
   * (`{ count, pairingCode, code, base64 }`) döner — ikisini de destekle.
   */
  private extractQrCode(response: EvolutionConnectResponse): unknown {
    if (response?.qrcode) {
      return response.qrcode;
    }
    if (response?.base64 || response?.code) {
      return response;
    }
    return null;
  }

  async getQr(): Promise<{ state: WhatsappConnectionState; qrcode: unknown }> {
    return this.connect();
  }

  async getStatus(): Promise<WhatsappStatus> {
    return this.getStatusRow();
  }

  /**
   * Hızlı, salt-DB kontrol (ağ çağrısı yapmaz) — `healthCheck()`/webhook
   * tarafından zaten dakikada bir (ya da anlık) güncellenen durumu okur.
   * Toplu gönderim öncesi "denemeye değer mi" diye bakmak için kullanılır;
   * durum bir dakikaya kadar bayat olabilir, bu kabul edilebilir (bkz.
   * dispatch tarafındaki devre kesici, bu boşluğu ikinci savunma katmanı
   * olarak kapatır).
   */
  async isConnected(): Promise<boolean> {
    const status = await this.getStatusRow();
    return status.state === WhatsappConnectionState.CONNECTED;
  }

  async disconnect(): Promise<WhatsappStatus> {
    await this.evolutionService.logout();
    return this.markState(WhatsappConnectionState.DISCONNECTED, null);
  }

  async reconnect(): Promise<{ state: WhatsappConnectionState; qrcode: unknown }> {
    this.logger.log('Manuel yeniden bağlanma denemesi.');
    return this.connect();
  }

  /** Evolution webhook'undan gelen connection.update olayını işler (gerçek zamanlı). */
  async handleConnectionUpdateEvent(data: { state?: string }): Promise<void> {
    const mapped = this.mapEvolutionState(data?.state as EvolutionConnectionState);
    await this.markState(mapped, null);
  }

  // Her dakika Evolution'a sorup durumu doğrula (webhook olayı kaçarsa yakalamak için).
  @Cron(CronExpression.EVERY_MINUTE)
  async healthCheck(): Promise<void> {
    const previous = await this.getStatusRow();

    let mapped: WhatsappConnectionState;
    try {
      const liveState = await this.fetchLiveState();
      mapped = this.mapEvolutionState(liveState);
      await this.markState(mapped, null);
    } catch (error) {
      // Evolution API'ye hiç ulaşılamadı (ör. container durmuş): durumu
      // "disconnected" olarak işaretle ki panel/izleme donuk kalmasın.
      const message = (error as Error).message;
      this.logger.warn(`Sağlık kontrolü Evolution API'ye ulaşamadı: ${message}`);
      mapped = WhatsappConnectionState.DISCONNECTED;
      await this.markState(mapped, null, message);
    }

    const wasConnected = previous.state === WhatsappConnectionState.CONNECTED;
    const isConnected = mapped === WhatsappConnectionState.CONNECTED;

    if (wasConnected && !isConnected) {
      this.logger.warn(
        `WhatsApp bağlantısı koptu (önceki durum: ${previous.state}, şimdi: ${mapped}). Otomatik yeniden bağlanma denenecek.`,
      );
    }

    if (!isConnected) {
      await this.maybeAutoReconnect();
    } else if (!wasConnected) {
      this.logger.log('WhatsApp bağlantısı yeniden kuruldu.');
      this.resetReconnectBackoff();
    }
  }

  private async maybeAutoReconnect(): Promise<void> {
    const now = new Date();
    if (this.nextReconnectAllowedAt && now < this.nextReconnectAllowedAt) {
      return;
    }

    const status = await this.getStatusRow();
    const attempts = status.reconnectAttempts + 1;

    try {
      this.logger.log(`Otomatik yeniden bağlanma deneniyor (deneme #${attempts}).`);
      await this.evolutionService.connect();
    } catch (error) {
      this.logger.error(`Otomatik yeniden bağlanma başarısız: ${(error as Error).message}`);
    }

    const delaySeconds = Math.min(
      RECONNECT_BASE_DELAY_SECONDS * 2 ** (attempts - 1),
      RECONNECT_MAX_DELAY_SECONDS,
    );
    this.nextReconnectAllowedAt = new Date(now.getTime() + delaySeconds * 1000);

    status.reconnectAttempts = attempts;
    status.lastError =
      status.lastError ?? 'Bağlantı koptu, otomatik yeniden bağlanma deneniyor.';
    await this.statusRepository.save(status);
  }

  private resetReconnectBackoff(): void {
    this.nextReconnectAllowedAt = null;
  }

  private mapEvolutionState(state: EvolutionConnectionState): WhatsappConnectionState {
    if (state === 'open') return WhatsappConnectionState.CONNECTED;
    if (state === 'connecting') return WhatsappConnectionState.CONNECTING;
    return WhatsappConnectionState.DISCONNECTED;
  }

  private async refreshStatusFromEvolution(): Promise<void> {
    let liveState: EvolutionConnectionState;
    try {
      liveState = await this.fetchLiveState();
    } catch (error) {
      if (error instanceof EvolutionApiError) {
        this.logger.warn(`Durum sorgulanamadı: ${error.message}`);
      }
      return;
    }
    await this.markState(this.mapEvolutionState(liveState), null);
  }

  private async markState(
    state: WhatsappConnectionState,
    connectedNumber: string | null,
    lastError: string | null = null,
  ): Promise<WhatsappStatus> {
    const status = await this.getStatusRow();
    const now = new Date();
    const wasConnected = status.state === WhatsappConnectionState.CONNECTED;

    status.state = state;
    status.lastCheckedAt = now;

    if (state === WhatsappConnectionState.CONNECTED) {
      status.lastConnectedAt = now;
      status.reconnectAttempts = 0;
      status.lastError = null;
      this.resetReconnectBackoff();

      if (!connectedNumber) {
        connectedNumber = await this.tryFetchConnectedNumber();
      }
      if (connectedNumber) {
        status.connectedNumber = connectedNumber;
      }
    } else {
      if (wasConnected) {
        status.lastDisconnectedAt = now;
        status.connectedNumber = null;
      }
      if (lastError) {
        status.lastError = lastError;
      }
    }

    return this.statusRepository.save(status);
  }

  private async tryFetchConnectedNumber(): Promise<string | null> {
    try {
      const details = await this.evolutionService.fetchInstanceDetails();
      return details?.ownerJid?.split('@')[0] ?? null;
    } catch {
      return null;
    }
  }

  private async getStatusRow(): Promise<WhatsappStatus> {
    const instanceName = this.evolutionService.getInstanceName();
    let status = await this.statusRepository.findOneBy({ instanceName });

    if (!status) {
      status = this.statusRepository.create({
        instanceName,
        state: WhatsappConnectionState.DISCONNECTED,
      });
      status = await this.statusRepository.save(status);
    }

    return status;
  }
}
