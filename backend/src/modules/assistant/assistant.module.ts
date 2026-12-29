import { Module } from '@nestjs/common';
import { AssistantService } from './application/assistant.service';
import { AssistantController } from './presentation/assistant.controller';

@Module({
  controllers: [AssistantController],
  providers: [AssistantService],
  exports: [AssistantService],
})
export class AssistantModule {}
