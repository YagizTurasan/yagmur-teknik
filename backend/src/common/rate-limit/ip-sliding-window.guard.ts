import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';

const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // 10 dakika
const MAX_TRACKED_IPS = 10_000;

/**
 * IP bazlı sliding-window hız sınırlayıcıların ortak çekirdeği
 * (LoginThrottleGuard, ConfirmThrottleGuard bunu extend eder).
 *
 * Eski halinde her guard kendi `Map<string, number[]>`'ını tutuyor, pencere
 * dışı kalan zaman damgalarını diziden siliyordu ama IP'nin map ANAHTARINI
 * hiç silmiyordu. Bu proje internet'e açık ve yıllarca gözetimsiz
 * çalışacağı için, her yeni IP kalıcı olarak bellekte birikip asla
 * silinmeyen, yavaş ama kesin bir memory leak'ti. Burada hem periyodik
 * temizlik (artık pencere dışında kalmış IP'ler map'ten tamamen silinir)
 * hem de üst sınır (anormal çok sayıda farklı IP görülürse en eski giriş
 * atılır) var.
 */
@Injectable()
export abstract class IpSlidingWindowGuard implements CanActivate, OnModuleDestroy {
  private readonly attemptsByIp = new Map<string, number[]>();
  private readonly cleanupTimer: NodeJS.Timeout;

  protected constructor(
    private readonly windowMs: number,
    private readonly maxRequestsPerWindow: number,
    private readonly tooManyRequestsMessage: string,
  ) {
    this.cleanupTimer = setInterval(() => this.cleanupStaleEntries(), CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupTimer);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const ip = request.ip;
    const now = Date.now();

    const recentAttempts = (this.attemptsByIp.get(ip) ?? []).filter(
      (timestamp) => now - timestamp < this.windowMs,
    );

    if (recentAttempts.length >= this.maxRequestsPerWindow) {
      throw new HttpException(this.tooManyRequestsMessage, HttpStatus.TOO_MANY_REQUESTS);
    }

    recentAttempts.push(now);
    this.setWithCap(ip, recentAttempts);
    return true;
  }

  private setWithCap(ip: string, recentAttempts: number[]): void {
    if (!this.attemptsByIp.has(ip) && this.attemptsByIp.size >= MAX_TRACKED_IPS) {
      // Üst sınıra ulaşıldı: Map ekleme sırasını korur, ilk anahtar en eski
      // demektir — yeni bir IP'ye yer açmak için onu çıkar.
      const oldestIp = this.attemptsByIp.keys().next().value;
      if (oldestIp !== undefined) {
        this.attemptsByIp.delete(oldestIp);
      }
    }
    this.attemptsByIp.set(ip, recentAttempts);
  }

  private cleanupStaleEntries(): void {
    const now = Date.now();
    for (const [ip, timestamps] of this.attemptsByIp) {
      const stillRelevant = timestamps.some((timestamp) => now - timestamp < this.windowMs);
      if (!stillRelevant) {
        this.attemptsByIp.delete(ip);
      }
    }
  }

  /** Sadece testler için: temizlik mantığını beklemeden tetikler. */
  runCleanupNow(): void {
    this.cleanupStaleEntries();
  }

  /** Sadece testler/gözlem için: şu an izlenen IP sayısı. */
  get trackedIpCount(): number {
    return this.attemptsByIp.size;
  }
}
