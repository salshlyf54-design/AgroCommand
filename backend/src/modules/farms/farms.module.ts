import { Module } from '@nestjs/common';
import { FarmsController } from './presentation/farms.controller';
import { FarmsService } from './application/farms.service';
import { FarmsRepository } from './infrastructure/farms.repository';

@Module({
  controllers: [FarmsController],
  providers: [FarmsService, FarmsRepository],
  exports: [FarmsService, FarmsRepository],
})
export class FarmsModule {}
