import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { CreateReportDto } from '../application/dto/report.dto';
import { ReportsService } from '../application/reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('alerts/list')
  listAlerts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
  ) {
    return this.reportsService.listAlerts(user, farmId);
  }

  @Patch('alerts/:id/acknowledge')
  acknowledgeAlert(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.acknowledgeAlert(id, user);
  }

  @Patch('alerts/:id/escalate')
  escalateAlert(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.escalateAlert(id, user);
  }

  @Get(':id/export/csv')
  exportCsv(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.exportCsv(id, user);
  }

  @Post(':id/share')
  shareReport(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.markShared(id, user);
  }

  @Get('audit-logs/list')
  listAuditLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
  ) {
    return this.reportsService.listAuditLogs(user, farmId);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
  ) {
    return this.reportsService.findAll(user, farmId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateReportDto, @CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.create(dto, user);
  }
}
