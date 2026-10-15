import { randomBytes } from 'crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Task } from '../tasks/entities/task.entity';
import { TaskRun } from '../task-runs/entities/task-run.entity';
import { TriggerSource } from '../task-runs/enums/trigger-source.enum';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { Employee } from '../employees/entities/employee.entity';
import { ShortCodeService } from '../common/short-code/short-code.service';
import { NotificationDispatcher } from '../notifications/notification-dispatcher';
import { WhatsappBatchCircuit } from '../notifications/whatsapp-batch-circuit';

export interface TriggerTaskParams {
  // recipients ilişkisi yüklenmiş olmalı (employeeIds verilmediyse buradan okunur).
  task: Task;
  triggerSource: TriggerSource;
  triggeredByUserId?: string | null;
  employeeIds?: string[];
}

/**
 * Manuel tetikleme, quick-send ve zamanlayıcının (cron poll) ortak çekirdeği.
 * Bir task_run + alıcı başına task_assignment (benzersiz short_code ile)
 * üretir. Kayıtlar oluşturulur oluşturulmaz döner — asıl gönderim ARKA PLANDA
 * yürütülür ki HTTP isteği/zamanlayıcı turu gönderimin bitmesini beklemesin.
 *
 * ÖNEMLİ: Gönderimin kendisi SIRALI ve throttle'lı kalır (ban riskini
 * artıracak bir paralel gönderim YOK) — bkz. dispatchAll(). Çok alıcılı bir
 * görevde WhatsApp bağlantısı koptuysa, her alıcı için boşa ~45sn (3 deneme ×
 * 15sn timeout) harcanmasın diye MultiChannelDispatcher, göndermeden önce
 * bağlantı durumunu kontrol eder ve art arda bağlantı hatası alınırsa bu
 * toplu gönderim için devre kesiciyi (WhatsappBatchCircuit) devreye sokar.
 */
@Injectable()
export class TaskEngineService {
  private readonly logger = new Logger(TaskEngineService.name);

  constructor(
    @InjectRepository(TaskRun)
    private readonly taskRunsRepository: Repository<TaskRun>,
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
    private readonly shortCodeService: ShortCodeService,
    private readonly dispatcher: NotificationDispatcher,
  ) {}

  async triggerTask(params: TriggerTaskParams): Promise<TaskRun> {
    const { task, triggerSource, triggeredByUserId = null } = params;

    const targetEmployeeIds =
      params.employeeIds && params.employeeIds.length > 0
        ? Array.from(new Set(params.employeeIds))
        : Array.from(new Set((task.recipients ?? []).map((r) => r.employeeId)));

    if (targetEmployeeIds.length === 0) {
      throw new BadRequestException('Tetiklenecek en az bir alıcı olmalı.');
    }

    const employees = await this.employeesRepository.findBy({
      id: In(targetEmployeeIds),
    });
    if (employees.length !== targetEmployeeIds.length) {
      throw new BadRequestException(
        'Alıcı listesinde geçersiz/var olmayan çalışan id(leri) var.',
      );
    }
    const employeeById = new Map(employees.map((e) => [e.id, e]));

    const run = this.taskRunsRepository.create({
      taskId: task.id,
      triggerSource,
      triggeredByUserId,
    });
    const savedRun = await this.taskRunsRepository.save(run);

    const assignments: TaskAssignment[] = [];
    for (const employeeId of targetEmployeeIds) {
      const shortCode = await this.shortCodeService.generate();

      const assignment = this.assignmentsRepository.create({
        taskRunId: savedRun.id,
        taskId: task.id,
        employeeId,
        shortCode,
        status: AssignmentStatus.PENDING,
        // E-mail "Görevi Tamamladım" linki için tek işe yarayan, tahmin edilemez token.
        confirmationToken: randomBytes(32).toString('hex'),
      });
      const savedAssignment = await this.assignmentsRepository.save(assignment);

      // Ekstra sorgu yapmadan dispatcher'ın loglayabilmesi için ilişkileri elle bağla.
      savedAssignment.task = task;
      savedAssignment.employee = employeeById.get(employeeId)!;

      assignments.push(savedAssignment);
    }

    this.logger.log(
      `Task "${task.title}" (${task.id}) tetiklendi → run ${savedRun.id}, ${targetEmployeeIds.length} alıcı.`,
    );

    // Kasıtlı olarak await edilmiyor: çağıran (HTTP isteği ya da zamanlayıcı
    // turu) kayıtlar oluşur oluşmaz devam etsin. Gerçek gönderim durumu
    // Takip ekranından (assignment.status) izlenir.
    void this.dispatchAll(assignments);

    return savedRun;
  }

  private async dispatchAll(assignments: TaskAssignment[]): Promise<void> {
    // Ban riskini artırmamak için gönderim SIRALI kalır (throttle
    // EvolutionService içinde zaten aralarında bekletiyor). Bu toplu
    // gönderime özel, taze bir devre kesici: WhatsApp'tan art arda bağlantı
    // hatası alınırsa kalan alıcılar için deneme bırakılır, e-mail kanalı
    // bundan etkilenmez.
    const circuit = new WhatsappBatchCircuit();

    for (const assignment of assignments) {
      try {
        await this.dispatcher.dispatchAssignment(assignment, circuit);
      } catch (error) {
        this.logger.error(
          `Assignment ${assignment.shortCode} gönderimi sırasında beklenmeyen hata: ${(error as Error).message}`,
        );
      }
    }
  }

  async getRunWithAssignments(runId: string): Promise<TaskRun | null> {
    return this.taskRunsRepository.findOne({
      where: { id: runId },
      relations: ['assignments', 'assignments.employee'],
    });
  }
}
