import { Module } from '@nestjs/common';
import { CasesController } from './presentation/cases.controller';
import { CasesService } from './application/cases.service';
import { CasesRepository } from './infrastructure/cases.repository';

@Module({
  controllers: [CasesController],
  providers: [CasesService, CasesRepository],
  exports: [CasesService, CasesRepository],
})
export class CasesModule {}
