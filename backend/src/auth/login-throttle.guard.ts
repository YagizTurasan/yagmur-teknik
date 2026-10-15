import { Injectable } from '@nestjs/common';
import { IpSlidingWindowGuard } from '../common/rate-limit/ip-sliding-window.guard';

const WINDOW_MS = 15 * 60 * 1000; // 15 dakika
const MAX_REQUESTS_PER_WINDOW = 20; // IP başına; kullanıcı bazlı kilit AuthService'te ayrıca uygulanır

/**
 * IP bazlı basit sliding-window hız sınırlayıcı. Kullanıcı bazlı 5-deneme
 * kilidine (AuthService) ek bir savunma katmanı: farklı kullanıcı adlarıyla
 * aynı IP'den yapılan dağıtık deneme saldırılarını da yavaşlatır.
 */
@Injectable()
export class LoginThrottleGuard extends IpSlidingWindowGuard {
  constructor() {
    super(
      WINDOW_MS,
      MAX_REQUESTS_PER_WINDOW,
      'Çok fazla giriş denemesi yapıldı. Lütfen bir süre sonra tekrar deneyin.',
    );
  }
}
