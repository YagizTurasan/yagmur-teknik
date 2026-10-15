import { BadRequestException } from '@nestjs/common';
import { normalizePhoneNumber } from './phone.util';

describe('normalizePhoneNumber', () => {
  it('bosluk/tire/parantez temizler', () => {
    expect(normalizePhoneNumber('0541 345 67 56')).toBe('905413456756');
    expect(normalizePhoneNumber('(0541) 345-67-56')).toBe('905413456756');
  });

  it('basindaki 0 ile 11 haneli yerel formati 90 ile degistirir', () => {
    expect(normalizePhoneNumber('05413456756')).toBe('905413456756');
  });

  it('ulke kodsuz 10 haneli cep numarasinin basina 90 ekler', () => {
    expect(normalizePhoneNumber('5413456756')).toBe('905413456756');
  });

  it('bastaki + isaretini temizler', () => {
    expect(normalizePhoneNumber('+905413456756')).toBe('905413456756');
  });

  it('bastaki 00 uluslararasi arama onekini temizler', () => {
    expect(normalizePhoneNumber('0090 541 345 67 56')).toBe('905413456756');
  });

  it('Turkiye disi bir numarayi (ornek: ABD) dokunmadan kabul eder', () => {
    expect(normalizePhoneNumber('+14155552671')).toBe('14155552671');
  });

  it('bos girdi icin BadRequestException firlatir', () => {
    expect(() => normalizePhoneNumber('')).toThrow(BadRequestException);
    expect(() => normalizePhoneNumber('   ')).toThrow(BadRequestException);
  });

  it('rakam olmayan karakter iceren girdi icin BadRequestException firlatir', () => {
    expect(() => normalizePhoneNumber('abc123')).toThrow(BadRequestException);
  });

  it('cok kisa bir numara icin BadRequestException firlatir', () => {
    expect(() => normalizePhoneNumber('12345')).toThrow(BadRequestException);
  });
});
