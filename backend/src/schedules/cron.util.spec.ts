import { BadRequestException } from '@nestjs/common';
import { computeNextRunAt, simpleConfigToCron } from './cron.util';
import { ScheduleMode } from './enums/schedule-mode.enum';

describe('simpleConfigToCron', () => {
  it('daily modda dogru cron ifadesini uretir', () => {
    expect(simpleConfigToCron({ mode: ScheduleMode.DAILY, hour: 9, minute: 30 })).toBe(
      '30 9 * * *',
    );
  });

  it('weekly modda weekday alani zorunludur', () => {
    expect(() => simpleConfigToCron({ mode: ScheduleMode.WEEKLY, hour: 9 })).toThrow(
      BadRequestException,
    );
  });

  it('monthly modda 28den buyuk gun degerini reddeder (kisa aylarda kacirma riski)', () => {
    expect(() =>
      simpleConfigToCron({ mode: ScheduleMode.MONTHLY, hour: 9, day: 29 }),
    ).toThrow(BadRequestException);
  });
});

describe('computeNextRunAt - DST (yaz/kis saati) davranisi', () => {
  // Turkiye 2016'dan beri DST uygulamadigi icin Europe/Istanbul ile gercek bir
  // saat kaymasi test edilemez. Musterinin schedules.timezone alani serbest
  // metin oldugundan (herhangi bir IANA bolgesi girilebilir), DST'nin dogru
  // ele alindigini gostermek icin gercekten DST uygulayan Europe/Berlin kullanildi.

  it('bahar ileri sarma (2026-03-29, 02:00->03:00) sirasinda var olmayan yerel saati atlar', () => {
    // "30 2 * * *" (her gun 02:30) - o gun yerel 02:30 hic var olmuyor.
    const from = new Date('2026-03-28T12:00:00Z');
    const next = computeNextRunAt('30 2 * * *', 'Europe/Berlin', from);
    // Ampirik olarak dogrulandi: cron-parser (Luxon tabanli) bosluktan sonraki
    // ilk gecerli ana ilerletir (03:30 CEST yerel = 01:30 UTC), o gunu atlamaz.
    expect(next.toISOString()).toBe('2026-03-29T01:30:00.000Z');
  });

  it('guz geri sarma (2026-10-25, 03:00->02:00) sirasinda iki kez olusan yerel saatte ILK olusumu secer', () => {
    // "30 2 * * *" - o gun yerel 02:30 iki kez yasaniyor (CEST'te ve CET'te).
    const from = new Date('2026-10-24T12:00:00Z');
    const next = computeNextRunAt('30 2 * * *', 'Europe/Berlin', from);
    // Ampirik olarak dogrulandi: ilk (erken, gecis-oncesi CEST) olusum secilir.
    expect(next.toISOString()).toBe('2026-10-25T00:30:00.000Z');
  });
});

describe('computeNextRunAt - ay sonu / yil donumu', () => {
  it('ayin 28i icin, o ay zaten gecmisse bir sonraki aya (yil donumu dahil) atlar', () => {
    // Aralik 28 09:00 (Istanbul, UTC+3 -> 06:00 UTC) zaten gecti varsayimiyla,
    // Aralik 29'dan basliyoruz - Ocak 28'e atlamali (yil degisimi dahil).
    const from = new Date('2026-12-29T00:00:00Z');
    const next = computeNextRunAt('0 9 28 * *', 'Europe/Istanbul', from);
    expect(next.toISOString()).toBe('2027-01-28T06:00:00.000Z');
  });

  it('gecersiz cron ifadesinde BadRequestException firlatir', () => {
    expect(() => computeNextRunAt('gecersiz ifade', 'Europe/Istanbul')).toThrow(
      BadRequestException,
    );
  });
});
