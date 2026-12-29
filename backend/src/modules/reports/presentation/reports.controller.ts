import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { CreateReportDto, SendTestEmailDto } from '../application/dto/report.dto';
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

  @Get(':id/export/xlsx')
  async exportXlsx(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const file = await this.reportsService.exportXlsx(id, user);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }

  @Get('emails/list')
  listEmails(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
  ) {
    return this.reportsService.listEmailNotifications(user, farmId);
  }

  @Post('emails/test')
  sendTestEmail(
    @Body() dto: SendTestEmailDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.sendTestEmail(dto, user);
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
