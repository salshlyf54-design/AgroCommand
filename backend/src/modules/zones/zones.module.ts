import { Module } from '@nestjs/common';
import { ZonesController } from './presentation/zones.controller';
import { ZonesService } from './application/zones.service';
import { ZonesRepository } from './infrastructure/zones.repository';

@Module({
  controllers: [ZonesController],
  providers: [ZonesService, ZonesRepository],
  exports: [ZonesService, ZonesRepository],
})
export class ZonesModule {}
