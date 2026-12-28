import { Module } from '@nestjs/common';
import { InspectionsController } from './presentation/inspections.controller';
import { InspectionsService } from './application/inspections.service';
import { InspectionsRepository } from './infrastructure/inspections.repository';

@Module({
  controllers: [InspectionsController],
  providers: [InspectionsService, InspectionsRepository],
  exports: [InspectionsService, InspectionsRepository],
})
export class InspectionsModule {}
