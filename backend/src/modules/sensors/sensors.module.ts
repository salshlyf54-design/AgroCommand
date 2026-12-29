import { Module } from '@nestjs/common';
import { SensorsService } from './application/sensors.service';
import { SensorsRepository } from './infrastructure/sensors.repository';
import { SensorsController } from './presentation/sensors.controller';

@Module({
  controllers: [SensorsController],
  providers: [SensorsService, SensorsRepository],
  exports: [SensorsService],
})
export class SensorsModule {}
