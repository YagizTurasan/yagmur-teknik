import { Injectable } from '@nestjs/common';

const CODE_REGEX = /\bG[\s-]*(\d+)\b/i;

const COMPLETION_KEYWORDS = [
  'tamam',
  'tamamdır',
  'tamamdir',
  'tamamlandı',
  'tamamlandi',
  'bitti',
  'yapıldı',
  'yapildi',
  'ok',
  'okay',
  'done',
];

/**
 * WhatsApp'tan gelen serbest metni çözümleyen saf (yan etkisiz) mantık.
 * Webhook servisinden ayrı tutulur ki bağımsız test edilebilsin.
 */
@Injectable()
export class MessageMatcherService {
  /** "G-142", "g142", "G 142" gibi varyasyonları "G-142" formuna normalize eder. */
  extractShortCode(text: string): string | null {
    const match = text.match(CODE_REGEX);
    if (!match) {
      return null;
    }
    return `G-${match[1]}`;
  }

  /** "tamam", "bitti", "yapıldı" gibi tamamlama niyeti taşıyan anahtar kelimeleri arar. */
  isCompletionIntent(text: string): boolean {
    const normalized = text.trim().toLowerCase();
    if (!normalized) {
      return false;
    }
    return COMPLETION_KEYWORDS.some((keyword) => normalized.includes(keyword));
  }
}
