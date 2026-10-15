import { MultiChannelDispatcher } from './multi-channel-dispatcher.service';
import { WhatsappBatchCircuit } from './whatsapp-batch-circuit';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { NotificationChannel } from '../tasks/enums/notification-channel.enum';

/**
 * dispatchAssignment()'in iki ayrı savunma katmanını test eder:
 * 1. Atomik "dispatchingAt" kilidi — aynı "pending" kaydı, ilk gönderim
 *    (TaskEngineService) ile periyodik yeniden deneme (WhatsappRetryService)
 *    aynı anda işlemeye çalışırsa, sadece BİRİ gerçek gönderimi yapmalı.
 * 2. WhatsApp fail-fast + devre kesici (PROMPT 6-B düzeltme notu) — bağlantı
 *    koptuğunda her alıcı için boşa ~45sn timeout harcanmaması gerekiyor.
 */
function buildQueryBuilder(affected: number) {
  const qb: any = {};
  qb.update = jest.fn().mockReturnValue(qb);
  qb.set = jest.fn().mockReturnValue(qb);
  qb.where = jest.fn().mockReturnValue(qb);
  qb.andWhere = jest.fn().mockReturnValue(qb);
  qb.execute = jest.fn().mockResolvedValue({ affected });
  return qb;
}

function buildAssignment(): TaskAssignment {
  return {
    id: 'assignment-1',
    shortCode: 'G-1',
    status: AssignmentStatus.PENDING,
    dispatchingAt: null,
    task: { employeeChannels: [NotificationChannel.WHATSAPP] },
  } as unknown as TaskAssignment;
}

describe('MultiChannelDispatcher.dispatchAssignment', () => {
  let whatsAppSender: { sendTaskMessage: jest.Mock; sendManagerNotification: jest.Mock };
  let emailSender: { sendTaskMessage: jest.Mock; sendManagerNotification: jest.Mock };
  let panelNotifier: { notify: jest.Mock };
  let alertsService: { alertSendFailed: jest.Mock };
  let whatsappConnectionService: { isConnected: jest.Mock };

  beforeEach(() => {
    whatsAppSender = {
      sendTaskMessage: jest.fn().mockResolvedValue({ channel: 'whatsapp', ok: true }),
      sendManagerNotification: jest.fn(),
    };
    emailSender = {
      sendTaskMessage: jest.fn().mockResolvedValue({ channel: 'email', ok: true }),
      sendManagerNotification: jest.fn(),
    };
    panelNotifier = { notify: jest.fn() };
    alertsService = { alertSendFailed: jest.fn() };
    // Varsayılan: bağlı - testler yalnızca ilgilendikleri senaryoda "false" yapar.
    whatsappConnectionService = { isConnected: jest.fn().mockResolvedValue(true) };
  });

  function buildDispatcher(assignmentsRepository: any) {
    return new MultiChannelDispatcher(
      assignmentsRepository,
      whatsAppSender as any,
      emailSender as any,
      panelNotifier as any,
      alertsService as any,
      whatsappConnectionService as any,
    );
  }

  describe('atomik dispatchingAt kilidi', () => {
    it('kilit BAŞKA bir süreç tarafından zaten alınmışsa (affected=0) hiçbir kanala göndermez', async () => {
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(0)),
        save: jest.fn(),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      await dispatcher.dispatchAssignment(buildAssignment());

      expect(whatsAppSender.sendTaskMessage).not.toHaveBeenCalled();
      expect(assignmentsRepository.save).not.toHaveBeenCalled();
    });

    it('kilidi BAŞARIYLA alırsa (affected=1) gönderimi yapar ve dispatchingAt temizler', async () => {
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(1)),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      const assignment = buildAssignment();
      await dispatcher.dispatchAssignment(assignment);

      expect(whatsAppSender.sendTaskMessage).toHaveBeenCalledTimes(1);
      expect(assignmentsRepository.save).toHaveBeenCalledTimes(1);
      expect(assignment.dispatchingAt).toBeNull();
      expect(assignment.status).toBe(AssignmentStatus.SENT);
    });

    it('aynı assignment için eşzamanlı 3 çağrıdan (ör. ilk gönderim + retry turu çakışması) sadece BİRİ göndermeyi başarır', async () => {
      // İlk çağrı kilidi alır (affected=1), sonraki ikisi 0 döner - gerçek
      // Postgres'teki "WHERE status=pending AND (dispatching_at IS NULL OR ...)"
      // koşullu UPDATE'inin, aynı satıra yarışan birden fazla çağrıdan sadece
      // birinin başarılı olmasıyla aynı davranışı taklit eder.
      let callCount = 0;
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockImplementation(() => {
          callCount += 1;
          return buildQueryBuilder(callCount === 1 ? 1 : 0);
        }),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      const assignment = buildAssignment();
      await Promise.all([
        dispatcher.dispatchAssignment(assignment),
        dispatcher.dispatchAssignment(assignment),
        dispatcher.dispatchAssignment(assignment),
      ]);

      // Mükerrer gönderim yok: 3 eşzamanlı çağrıya rağmen tam olarak 1 gerçek gönderim.
      expect(whatsAppSender.sendTaskMessage).toHaveBeenCalledTimes(1);
    });
  });

  describe('WhatsApp fail-fast + devre kesici (PROMPT 6-B düzeltme notu)', () => {
    it('WhatsApp bağlı değilse HİÇ DENEMEDEN pending bırakır (boşa timeout yakılmaz)', async () => {
      whatsappConnectionService.isConnected.mockResolvedValue(false);
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(1)),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      const assignment = buildAssignment();
      await dispatcher.dispatchAssignment(assignment);

      expect(whatsAppSender.sendTaskMessage).not.toHaveBeenCalled();
      expect(assignment.status).toBe(AssignmentStatus.PENDING); // retry servisi tekrar deneyecek
      expect(assignment.failureReason).toContain('bağlı değil');
    });

    it('e-mail kanalı WhatsApp bağlı değilken de ÇALIŞMAYA DEVAM eder', async () => {
      whatsappConnectionService.isConnected.mockResolvedValue(false);
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(1)),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      const assignment = buildAssignment();
      assignment.task.employeeChannels = [NotificationChannel.WHATSAPP, NotificationChannel.EMAIL];
      await dispatcher.dispatchAssignment(assignment);

      expect(whatsAppSender.sendTaskMessage).not.toHaveBeenCalled();
      expect(emailSender.sendTaskMessage).toHaveBeenCalledTimes(1);
      // E-mail başarılı olduğu için genel durum SENT olmalı (whatsapp'ın pending kalması değil).
      expect(assignment.status).toBe(AssignmentStatus.SENT);
    });

    it('devre kesici tetiklenmişse (art arda 2 bağlantı hatası) hiç denemeden atlar', async () => {
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(1)),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);
      const circuit = new WhatsappBatchCircuit();

      // İlk iki gerçek deneme bağlantı hatasıyla başarısız olsun (retryable:true).
      whatsAppSender.sendTaskMessage
        .mockResolvedValueOnce({ channel: 'whatsapp', ok: false, retryable: true, reason: 'timeout' })
        .mockResolvedValueOnce({ channel: 'whatsapp', ok: false, retryable: true, reason: 'timeout' });

      await dispatcher.dispatchAssignment(buildAssignment(), circuit);
      await dispatcher.dispatchAssignment(buildAssignment(), circuit);
      expect(circuit.isTripped()).toBe(true);

      // Üçüncü çağrıda artık gerçek deneme yapılmamalı.
      await dispatcher.dispatchAssignment(buildAssignment(), circuit);
      expect(whatsAppSender.sendTaskMessage).toHaveBeenCalledTimes(2); // 3. çağrı sendTaskMessage'a ulaşmadı
    });

    it('devre kesici YOKSA (circuit verilmezse) her çağrı kendi başına denenir', async () => {
      const assignmentsRepository: any = {
        createQueryBuilder: jest.fn().mockReturnValue(buildQueryBuilder(1)),
        save: jest.fn().mockImplementation((a: TaskAssignment) => Promise.resolve(a)),
      };
      const dispatcher = buildDispatcher(assignmentsRepository);

      whatsAppSender.sendTaskMessage.mockResolvedValue({
        channel: 'whatsapp',
        ok: false,
        retryable: true,
        reason: 'timeout',
      });

      await dispatcher.dispatchAssignment(buildAssignment());
      await dispatcher.dispatchAssignment(buildAssignment());
      await dispatcher.dispatchAssignment(buildAssignment());

      expect(whatsAppSender.sendTaskMessage).toHaveBeenCalledTimes(3);
    });
  });
});
