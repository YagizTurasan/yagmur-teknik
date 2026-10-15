import { BadRequestException } from '@nestjs/common';

/**
 * Serbest formatlı bir telefon numarasını ülke koduyla, başında + olmadan
 * normalize eder (ör. "0555 123 45 67" -> "905551234567").
 *
 * Kurallar:
 * - Boşluk, tire, parantez, nokta temizlenir.
 * - Baştaki "+" veya "00" (uluslararası arama öneki) atılır.
 * - Türkiye'ye özel: 11 haneli "0XXXXXXXXXX" yerel format -> baştaki 0, 90 ile değişir.
 * - Türkiye'ye özel: 10 haneli "5XXXXXXXXX" (ülke kodsuz cep numarası) -> başına 90 eklenir.
 * - Sonuç 10-15 hane aralığında değilse (E.164 sınırları) geçersiz sayılır.
 */
export function normalizePhoneNumber(rawInput: string): string {
  if (!rawInput || !rawInput.trim()) {
    throw new BadRequestException('Telefon numarası boş olamaz.');
  }

  let digits = rawInput.trim().replace(/[\s\-().]/g, '');

  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (!/^\d+$/.test(digits)) {
    throw new BadRequestException(
      `Geçersiz telefon numarası formatı: ${rawInput}`,
    );
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `90${digits.slice(1)}`;
  }

  if (digits.length === 10 && digits.startsWith('5')) {
    digits = `90${digits}`;
  }

  if (digits.length < 10 || digits.length > 15) {
    throw new BadRequestException(
      `Geçersiz telefon numarası uzunluğu: ${rawInput}`,
    );
  }

  return digits;
}
