import { Module } from '@nestjs/common';
import { DronesService } from './application/drones.service';
import { DronesRepository } from './infrastructure/drones.repository';
import { DronesController } from './presentation/drones.controller';

@Module({
  controllers: [DronesController],
  providers: [DronesService, DronesRepository],
  exports: [DronesService],
})
export class DronesModule {}
