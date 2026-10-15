export interface CircuitObservableResult {
  ok: boolean;
  // true: bağlantı/geçici sorun (yeniden denenebilir); false: kalıcı hata (ör. geçersiz numara).
  retryable?: boolean;
}

const CONNECTION_FAILURE_TRIP_THRESHOLD = 2;

/**
 * Tek bir toplu gönderimin (ör. TaskEngineService.dispatchAll → tek bir
 * triggerTask() çağrısı) ömrü boyunca yaşayan devre kesici. `whatsapp_status`
 * tablosundaki durum bilgisi bayat olabilir (en fazla ~1 dakika); bu yüzden
 * "connected" görünse bile art arda gerçek bağlantı hatası alınırsa, bu
 * toplu gönderimdeki KALAN alıcılar için WhatsApp denemesi bırakılır —
 * her biri için boşa ~45sn timeout harcanmasın diye.
 *
 * Her triggerTask() çağrısında YENİDEN oluşturulur: bir tetiklemedeki arıza,
 * başka bir tetiklemeyi (ya da retry servisinin kendi turunu) etkilemez.
 */
export class WhatsappBatchCircuit {
  private consecutiveConnectionFailures = 0;
  private tripped = false;

  isTripped(): boolean {
    return this.tripped;
  }

  recordResult(result: CircuitObservableResult): void {
    if (result.ok) {
      this.consecutiveConnectionFailures = 0;
      return;
    }

    if (result.retryable) {
      this.consecutiveConnectionFailures += 1;
      if (this.consecutiveConnectionFailures >= CONNECTION_FAILURE_TRIP_THRESHOLD) {
        this.tripped = true;
      }
    } else {
      // Kalıcı hata (ör. geçersiz numara formatı) bağlantı sorunu değildir,
      // devre kesici sayacını etkilemesin.
      this.consecutiveConnectionFailures = 0;
    }
  }
}
