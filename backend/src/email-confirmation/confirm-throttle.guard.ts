import { Injectable } from '@nestjs/common';
import { IpSlidingWindowGuard } from '../common/rate-limit/ip-sliding-window.guard';

const WINDOW_MS = 15 * 60 * 1000; // 15 dakika
const MAX_REQUESTS_PER_WINDOW = 30; // gerçek kullanıcılar e-postadan tıklar, cömert bir sınır yeterli

/** Public /confirm/:token ucu için IP bazlı makul hız sınırı. */
@Injectable()
export class ConfirmThrottleGuard extends IpSlidingWindowGuard {
  constructor() {
    super(
      WINDOW_MS,
      MAX_REQUESTS_PER_WINDOW,
      'Çok fazla istek yapıldı. Lütfen bir süre sonra tekrar deneyin.',
    );
  }
}
