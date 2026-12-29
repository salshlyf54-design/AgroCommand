import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import {
  AbortDroneMissionDto,
  CompleteDroneMissionDto,
  CreateDroneMissionDto,
  PreflightCheckDto,
} from '../application/dto/drone.dto';
import { DronesService } from '../application/drones.service';

@Controller('drones')
@UseGuards(JwtAuthGuard)
export class DronesController {
  constructor(private readonly service: DronesService) {}

  @Get('missions')
  listMissions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('zoneId') zoneId?: string,
  ) {
    return this.service.listMissions(user, farmId, zoneId);
  }

  @Post('missions')
  createMission(
    @Body() dto: CreateDroneMissionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createMission(dto, user);
  }

  @Post('missions/:id/preflight')
  runPreflight(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: PreflightCheckDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.runPreflight(id, dto, user);
  }

  @Post('missions/:id/start')
  startMission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.startMission(id, user);
  }

  @Post('missions/:id/complete')
  completeMission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompleteDroneMissionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.completeMission(id, dto, user);
  }

  @Post('missions/:id/abort')
  abortMission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AbortDroneMissionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.abortMission(id, dto, user);
  }
}
