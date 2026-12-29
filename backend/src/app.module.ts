import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { FarmAccessModule } from './common/guards/farm-access.service';
import { HealthController } from './health.controller';
import { AuditModule } from './infrastructure/audit/audit.module';
import { MailModule } from './infrastructure/mail/mail.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AssistantModule } from './modules/assistant/assistant.module';
import { AuthModule } from './modules/auth/auth.module';
import { CasesModule } from './modules/cases/cases.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DronesModule } from './modules/drones/drones.module';
import { FarmsModule } from './modules/farms/farms.module';
import { InspectionsModule } from './modules/inspections/inspections.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SensorsModule } from './modules/sensors/sensors.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { TreesModule } from './modules/trees/trees.module';
import { UsersModule } from './modules/users/users.module';
import { ZonesModule } from './modules/zones/zones.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    MailModule,
    FarmAccessModule,
    AuthModule,
    UsersModule,
    FarmsModule,
    ZonesModule,
    TreesModule,
    InspectionsModule,
    CasesModule,
    TasksModule,
    DashboardModule,
    ReportsModule,
    SensorsModule,
    DronesModule,
    AssistantModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
