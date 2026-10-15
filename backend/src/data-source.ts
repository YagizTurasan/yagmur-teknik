import { DataSource, DataSourceOptions } from 'typeorm';

/**
 * TypeORM CLI'nin (migration:generate/run/revert) kullandığı bağımsız
 * DataSource. app.module.ts'teki TypeOrmModule.forRootAsync ile aynı bağlantı
 * bilgilerini kullanır, ama Nest'in DI/ConfigService'ine bağımlı değildir —
 * CLI, Nest uygulamasını hiç başlatmadan bu dosyayı doğrudan yükler.
 *
 * Container içinde çalıştığından DB_HOST vb. zaten process.env'de hazır
 * (docker-compose environment: bloğundan), ayrıca .env okumaya gerek yok.
 */
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [__dirname + '/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
};

const AppDataSource = new DataSource(dataSourceOptions);

export default AppDataSource;
