import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { WhatsappBatchCircuit } from './whatsapp-batch-circuit';

/**
 * Gönderim detayının soyutlandığı nokta. Görev motoru gerçek WhatsApp/e-mail
 * mantığını bilmez, sadece bu arayüze bağlıdır. Prompt 3 (WhatsApp) ve
 * Prompt 4 (bildirim/e-mail) bu sınıfı implemente eden yeni bir provider ile
 * `NotificationsModule` içindeki `useClass` bağlamasını değiştirecek.
 *
 * ÖNEMLİ: Metotlara geçirilen `assignment` parametresinin `task` ve
 * `employee` ilişkileri çağıran taraf tarafından önceden doldurulmuş olmalı
 * (loglamak/göndermek için ad, telefon, mesaj metni vb. buradan okunur).
 *
 * `circuit` opsiyoneldir: bir toplu gönderimin (bkz. TaskEngineService.dispatchAll)
 * tüm çağrıları arasında PAYLAŞILAN, o toplu işleme özel bir WhatsappBatchCircuit
 * örneğidir — art arda bağlantı hatası alınırsa kalan alıcılar için WhatsApp
 * denemesini keser. Verilmezse (ör. tekil çağrılarda) devre kesici uygulanmaz.
 */
export abstract class NotificationDispatcher {
  abstract dispatchAssignment(
    assignment: TaskAssignment,
    circuit?: WhatsappBatchCircuit,
  ): Promise<void>;
  abstract notifyManagerCompleted(assignment: TaskAssignment): Promise<void>;
}
