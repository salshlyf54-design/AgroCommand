import { Module } from '@nestjs/common';
import { TreesController } from './presentation/trees.controller';
import { TreesService } from './application/trees.service';
import { TreesRepository } from './infrastructure/trees.repository';

@Module({
  controllers: [TreesController],
  providers: [TreesService, TreesRepository],
  exports: [TreesService, TreesRepository],
})
export class TreesModule {}
