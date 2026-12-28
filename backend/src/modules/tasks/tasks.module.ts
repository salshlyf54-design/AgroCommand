import { Module } from '@nestjs/common';
import { TasksController } from './presentation/tasks.controller';
import { TasksService } from './application/tasks.service';
import { TasksRepository } from './infrastructure/tasks.repository';

@Module({
  controllers: [TasksController],
  providers: [TasksService, TasksRepository],
  exports: [TasksService, TasksRepository],
})
export class TasksModule {}
