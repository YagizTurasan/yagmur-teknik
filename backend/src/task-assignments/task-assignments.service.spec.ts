import { TaskAssignmentsService } from './task-assignments.service';
import { TaskAssignment } from './entities/task-assignment.entity';
import { AssignmentStatus } from './enums/assignment-status.enum';

/**
 * "G-142 tamam" akışının (webhook, e-mail onay linki, panel) tekrar tekrar
 * çağrılsa bile GÜVENLİ olduğunu (idempotent) doğrular — ör. çalışan aynı
 * mesajı iki kez yazarsa, ya da e-mail onay linki forward edilip tekrar
 * tıklanırsa yönetici bildirimi/tamamlanma zaman damgası tekrar tetiklenmemeli.
 */
function buildAssignment(status: AssignmentStatus): TaskAssignment {
  return {
    id: 'assignment-1',
    shortCode: 'G-1',
    status,
    completedAt: null,
    confirmationText: null,
    employee: { fullName: 'Test Çalışan' },
    task: { title: 'Test Görevi' },
  } as unknown as TaskAssignment;
}

describe('TaskAssignmentsService.completeAssignment - tamamlama idempotency', () => {
  let repository: { findOne: jest.Mock; save: jest.Mock };
  let dispatcher: { notifyManagerCompleted: jest.Mock; dispatchAssignment: jest.Mock };
  let service: TaskAssignmentsService;

  beforeEach(() => {
    dispatcher = {
      notifyManagerCompleted: jest.fn().mockResolvedValue(undefined),
      dispatchAssignment: jest.fn(),
    };
  });

  it('pending bir assignment ilk çağrıda tamamlanır ve yönetici bildirimi TAM 1 KEZ tetiklenir', async () => {
    const assignment = buildAssignment(AssignmentStatus.PENDING);
    repository = {
      findOne: jest.fn().mockResolvedValue(assignment),
      save: jest.fn().mockImplementation((a) => Promise.resolve(a)),
    };
    service = new TaskAssignmentsService(repository as any, dispatcher as any);

    const result = await service.completeAssignment('G-1', 'tamam');

    expect(result.outcome).toBe('completed');
    expect(assignment.status).toBe(AssignmentStatus.COMPLETED);
    expect(assignment.completedAt).not.toBeNull();
    expect(dispatcher.notifyManagerCompleted).toHaveBeenCalledTimes(1);
  });

  it('ZATEN tamamlanmış bir assignment için tekrar çağrıldığında yönetici bildirimi BİR DAHA tetiklenmez', async () => {
    const assignment = buildAssignment(AssignmentStatus.COMPLETED);
    assignment.completedAt = new Date('2026-01-01T09:00:00Z');
    assignment.confirmationText = 'İlk onay';

    repository = {
      findOne: jest.fn().mockResolvedValue(assignment),
      save: jest.fn(),
    };
    service = new TaskAssignmentsService(repository as any, dispatcher as any);

    const result = await service.completeAssignment('G-1', 'ikinci deneme: tamam');

    expect(result.outcome).toBe('already_completed');
    // Orijinal tamamlanma zamanı/metni DEĞİŞMEMELİ - ikinci çağrı hiçbir şeyi güncellemez.
    expect(assignment.completedAt).toEqual(new Date('2026-01-01T09:00:00Z'));
    expect(assignment.confirmationText).toBe('İlk onay');
    expect(repository.save).not.toHaveBeenCalled();
    expect(dispatcher.notifyManagerCompleted).not.toHaveBeenCalled();
  });

  it('iptal edilmiş bir assignment tamamlanamaz, mevcut durumu değişmez', async () => {
    const assignment = buildAssignment(AssignmentStatus.CANCELLED);
    repository = {
      findOne: jest.fn().mockResolvedValue(assignment),
      save: jest.fn(),
    };
    service = new TaskAssignmentsService(repository as any, dispatcher as any);

    const result = await service.completeAssignment('G-1', 'tamam');

    expect(result.outcome).toBe('cancelled');
    expect(assignment.status).toBe(AssignmentStatus.CANCELLED);
    expect(repository.save).not.toHaveBeenCalled();
    expect(dispatcher.notifyManagerCompleted).not.toHaveBeenCalled();
  });

  it('var olmayan bir short_code için not_found döner', async () => {
    repository = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };
    service = new TaskAssignmentsService(repository as any, dispatcher as any);

    const result = await service.completeAssignment('G-999', 'tamam');

    expect(result.outcome).toBe('not_found');
    expect(result.assignment).toBeNull();
  });

  it('aynı short_code icin ard arda 2 kez completeAssignment cagirmak (webhook cift-tetikleme senaryosu) ikinci ciddi bir etki yaratmaz', async () => {
    const assignment = buildAssignment(AssignmentStatus.PENDING);
    repository = {
      findOne: jest.fn().mockResolvedValue(assignment),
      save: jest.fn().mockImplementation((a) => {
        Object.assign(assignment, a);
        return Promise.resolve(a);
      }),
    };
    service = new TaskAssignmentsService(repository as any, dispatcher as any);

    const first = await service.completeAssignment('G-1', 'tamam');
    const second = await service.completeAssignment('G-1', 'tamam - tekrar');

    expect(first.outcome).toBe('completed');
    expect(second.outcome).toBe('already_completed');
    expect(dispatcher.notifyManagerCompleted).toHaveBeenCalledTimes(1);
  });
});
