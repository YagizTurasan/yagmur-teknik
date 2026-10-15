import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1784726021707 implements MigrationInterface {
    name = 'InitialSchema1784726021707'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "employees" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "full_name" character varying NOT NULL, "phone" character varying NOT NULL, "email" character varying, "is_active" boolean NOT NULL DEFAULT true, "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_cbc362d1c574464a63d3acc3ead" UNIQUE ("phone"), CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'manager')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "username" character varying NOT NULL, "password_hash" character varying NOT NULL, "full_name" character varying, "email" character varying, "role" "public"."users_role_enum" NOT NULL DEFAULT 'admin', "is_active" boolean NOT NULL DEFAULT true, "failed_login_attempts" integer NOT NULL DEFAULT '0', "locked_until" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "schedules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "task_id" uuid NOT NULL, "cron_expression" character varying NOT NULL, "simple_config" jsonb, "timezone" character varying NOT NULL DEFAULT 'Europe/Istanbul', "is_active" boolean NOT NULL DEFAULT true, "next_run_at" TIMESTAMP WITH TIME ZONE, "last_run_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_b44dc5f0235c397323fd07bcfce" UNIQUE ("task_id"), CONSTRAINT "REL_b44dc5f0235c397323fd07bcfc" UNIQUE ("task_id"), CONSTRAINT "PK_7e33fc2ea755a5765e3564e66dd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."tasks_trigger_type_enum" AS ENUM('manual', 'scheduled')`);
        await queryRunner.query(`CREATE TABLE "tasks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "message_body" text NOT NULL, "trigger_type" "public"."tasks_trigger_type_enum" NOT NULL, "employee_channels" jsonb NOT NULL DEFAULT '["whatsapp"]', "manager_channels" jsonb NOT NULL DEFAULT '["panel"]', "created_by_user_id" uuid, "is_active" boolean NOT NULL DEFAULT true, "is_adhoc" boolean NOT NULL DEFAULT false, "overdue_after_minutes" integer NOT NULL DEFAULT '120', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_recipients" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "task_id" uuid NOT NULL, "employee_id" uuid NOT NULL, CONSTRAINT "UQ_af5cce9e489903ecf6e200537a0" UNIQUE ("task_id", "employee_id"), CONSTRAINT "PK_83b5eaee44c823c6ac6922a5be4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."whatsapp_status_state_enum" AS ENUM('connected', 'connecting', 'disconnected')`);
        await queryRunner.query(`CREATE TABLE "whatsapp_status" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "instance_name" character varying NOT NULL, "state" "public"."whatsapp_status_state_enum" NOT NULL DEFAULT 'disconnected', "connected_number" character varying, "last_checked_at" TIMESTAMP WITH TIME ZONE, "last_connected_at" TIMESTAMP WITH TIME ZONE, "last_disconnected_at" TIMESTAMP WITH TIME ZONE, "reconnect_attempts" integer NOT NULL DEFAULT '0', "last_error" text, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_7245ba8ac8613e1a5a8579fc444" UNIQUE ("instance_name"), CONSTRAINT "PK_f1b8e1a737e67b3812733cd2198" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."task_assignments_status_enum" AS ENUM('pending', 'sent', 'delivered', 'completed', 'failed', 'cancelled')`);
        await queryRunner.query(`CREATE TABLE "task_assignments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "task_run_id" uuid NOT NULL, "task_id" uuid NOT NULL, "employee_id" uuid NOT NULL, "short_code" character varying NOT NULL, "status" "public"."task_assignments_status_enum" NOT NULL DEFAULT 'pending', "sent_at" TIMESTAMP WITH TIME ZONE, "completed_at" TIMESTAMP WITH TIME ZONE, "confirmation_text" text, "failure_reason" text, "dispatching_at" TIMESTAMP WITH TIME ZONE, "whatsapp_message_id" character varying, "confirmation_token" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_1290fdd34bcf295b869ee0d578b" UNIQUE ("short_code"), CONSTRAINT "UQ_d39f53b1f000fe9b86fc21bcba1" UNIQUE ("confirmation_token"), CONSTRAINT "PK_b68f42cf36d807d8a19a96066d7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a438c6a767d6433c5b449da8eb" ON "task_assignments" ("employee_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_464a6ea0e70dc2600677640c79" ON "task_assignments" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_b21b50a53d58a1b2381cd39665" ON "task_assignments" ("created_at") `);
        await queryRunner.query(`CREATE TYPE "public"."task_runs_trigger_source_enum" AS ENUM('manual', 'scheduled')`);
        await queryRunner.query(`CREATE TABLE "task_runs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "task_id" uuid NOT NULL, "trigger_source" "public"."task_runs_trigger_source_enum" NOT NULL, "triggered_by_user_id" uuid, "triggered_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_52c37d0e12c4de37ae7bbff7850" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "system_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "level" character varying(10) NOT NULL, "context" character varying(150) NOT NULL, "message" text NOT NULL, "meta" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_56861c4b9d16aa90259f4ce0a2c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a4d57d243d15a45c981aaab0e2" ON "system_logs" ("level") `);
        await queryRunner.query(`CREATE INDEX "IDX_290fa60ac4358407746458bbd2" ON "system_logs" ("context") `);
        await queryRunner.query(`CREATE INDEX "IDX_9a4a24c8ff8bf34d20d97cf448" ON "system_logs" ("created_at") `);
        await queryRunner.query(`CREATE TABLE "settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying NOT NULL, "value" jsonb, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_c8639b7626fa94ba8265628f214" UNIQUE ("key"), CONSTRAINT "PK_0669fe20e252eb692bf4d344975" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum" AS ENUM('task_completed', 'whatsapp_disconnected', 'whatsapp_recovered', 'send_failed')`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."notifications_type_enum" NOT NULL, "title" character varying NOT NULL, "body" text NOT NULL, "related_task_id" uuid, "related_assignment_id" uuid, "is_read" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f12148ce379462ebbb4d06cc13" ON "notifications" ("is_read") `);
        await queryRunner.query(`ALTER TABLE "schedules" ADD CONSTRAINT "FK_b44dc5f0235c397323fd07bcfce" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD CONSTRAINT "FK_932b7ae90148e482bc27b0a6d65" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_recipients" ADD CONSTRAINT "FK_e0cdf1f6f74a51a0f93157c9dfa" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_recipients" ADD CONSTRAINT "FK_04288be85650b839294f2ccd086" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_assignments" ADD CONSTRAINT "FK_42e3fc8ae8f990ed12557bf3eb4" FOREIGN KEY ("task_run_id") REFERENCES "task_runs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_assignments" ADD CONSTRAINT "FK_b389f4488d0a8241c3c98273966" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_assignments" ADD CONSTRAINT "FK_a438c6a767d6433c5b449da8ebb" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_runs" ADD CONSTRAINT "FK_33f9addf6e998af00182fe26336" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_runs" ADD CONSTRAINT "FK_6e22cce293518744ad0f8e6c4a0" FOREIGN KEY ("triggered_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_runs" DROP CONSTRAINT "FK_6e22cce293518744ad0f8e6c4a0"`);
        await queryRunner.query(`ALTER TABLE "task_runs" DROP CONSTRAINT "FK_33f9addf6e998af00182fe26336"`);
        await queryRunner.query(`ALTER TABLE "task_assignments" DROP CONSTRAINT "FK_a438c6a767d6433c5b449da8ebb"`);
        await queryRunner.query(`ALTER TABLE "task_assignments" DROP CONSTRAINT "FK_b389f4488d0a8241c3c98273966"`);
        await queryRunner.query(`ALTER TABLE "task_assignments" DROP CONSTRAINT "FK_42e3fc8ae8f990ed12557bf3eb4"`);
        await queryRunner.query(`ALTER TABLE "task_recipients" DROP CONSTRAINT "FK_04288be85650b839294f2ccd086"`);
        await queryRunner.query(`ALTER TABLE "task_recipients" DROP CONSTRAINT "FK_e0cdf1f6f74a51a0f93157c9dfa"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_932b7ae90148e482bc27b0a6d65"`);
        await queryRunner.query(`ALTER TABLE "schedules" DROP CONSTRAINT "FK_b44dc5f0235c397323fd07bcfce"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f12148ce379462ebbb4d06cc13"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`DROP TABLE "settings"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9a4a24c8ff8bf34d20d97cf448"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_290fa60ac4358407746458bbd2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a4d57d243d15a45c981aaab0e2"`);
        await queryRunner.query(`DROP TABLE "system_logs"`);
        await queryRunner.query(`DROP TABLE "task_runs"`);
        await queryRunner.query(`DROP TYPE "public"."task_runs_trigger_source_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b21b50a53d58a1b2381cd39665"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_464a6ea0e70dc2600677640c79"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a438c6a767d6433c5b449da8eb"`);
        await queryRunner.query(`DROP TABLE "task_assignments"`);
        await queryRunner.query(`DROP TYPE "public"."task_assignments_status_enum"`);
        await queryRunner.query(`DROP TABLE "whatsapp_status"`);
        await queryRunner.query(`DROP TYPE "public"."whatsapp_status_state_enum"`);
        await queryRunner.query(`DROP TABLE "task_recipients"`);
        await queryRunner.query(`DROP TABLE "tasks"`);
        await queryRunner.query(`DROP TYPE "public"."tasks_trigger_type_enum"`);
        await queryRunner.query(`DROP TABLE "schedules"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
        await queryRunner.query(`DROP TABLE "employees"`);
    }

}
