import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

const SEQUENCE_NAME = 'task_assignment_short_code_seq';

/**
 * task_assignments.short_code üretim mekanizması (ör. "G-142").
 * Postgres sequence kullanır; numaralar hep artar, tekrar kullanılmaz.
 * Asıl kullanımı (görev tetikleme motoru) Prompt 2/3'te.
 */
@Injectable()
export class ShortCodeService implements OnModuleInit {
  private readonly logger = new Logger(ShortCodeService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    // DDL'de (CREATE SEQUENCE) identifier parametrik hale getirilemez — SQL'in
    // kendi kısıtı, herhangi bir veritabanında mümkün değil. SEQUENCE_NAME
    // sabit, kullanıcı girdisi değil; yine de identifier'ı doğru şekilde
    // tırnaklıyoruz (string interpolation yerine).
    await this.dataSource.query(
      `CREATE SEQUENCE IF NOT EXISTS "${SEQUENCE_NAME}"`,
    );
    this.logger.log(`"${SEQUENCE_NAME}" sequence hazır.`);
  }

  async generate(): Promise<string> {
    // Her çağrıda çalışan asıl sorgu — burada gerçek parametre bağlama
    // mümkün (regclass cast'i sayesinde), bu yüzden string interpolation
    // yerine kullanılıyor.
    const rows: Array<{ nextval: string }> = await this.dataSource.query(
      `SELECT nextval($1::regclass) as nextval`,
      [SEQUENCE_NAME],
    );
    return `G-${rows[0].nextval}`;
  }
}
