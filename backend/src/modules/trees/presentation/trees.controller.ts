import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { HealthStatus } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { CreateTreeDto, UpdateTreeDto } from '../application/dto/tree.dto';
import { TreesService } from '../application/trees.service';

@Controller('trees')
@UseGuards(JwtAuthGuard)
export class TreesController {
  constructor(private readonly treesService: TreesService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('zoneId') zoneId?: string,
    @Query('healthStatus') healthStatus?: HealthStatus,
    @Query('search') search?: string,
  ) {
    return this.treesService.findAll(user, { farmId, zoneId, healthStatus, search });
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.treesService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateTreeDto, @CurrentUser() user: AuthenticatedUser) {
    return this.treesService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTreeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.treesService.update(id, dto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.treesService.remove(id, user);
  }
}
