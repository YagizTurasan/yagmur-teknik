/**
 * Evolution API çağrılarından fırlatılan hata. `isConnectionError=true` olan
 * hatalar (ağ/timeout/5xx) yeniden denenebilir kabul edilir; `false` olanlar
 * (4xx, ör. geçersiz numara) kalıcı kabul edilir ve retry kuyruğuna girmez.
 */
export class EvolutionApiError extends Error {
  constructor(
    message: string,
    public readonly isConnectionError: boolean,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'EvolutionApiError';
  }
}
