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
import {
  CreateSensorDeviceDto,
  CreateSensorReadingDto,
  CreateWeatherRecordDto,
  UpdateSensorDeviceDto,
} from '../application/dto/sensor.dto';
import { SensorsService } from '../application/sensors.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class SensorsController {
  constructor(private readonly service: SensorsService) {}

  @Get('sensors/overview')
  getOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('zoneId') zoneId?: string,
  ) {
    return this.service.getOverview(user, farmId, zoneId);
  }

  @Post('sensors/devices')
  createDevice(
    @Body() dto: CreateSensorDeviceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createDevice(dto, user);
  }

  @Patch('sensors/devices/:id')
  updateDevice(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSensorDeviceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateDevice(id, dto, user);
  }

  // Matches both /sensors/readings AND the PDF API contract /api/v1/device-readings (p. 27)
  @Post('sensors/readings')
  recordReading(
    @Body() dto: CreateSensorReadingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordReading(dto, user);
  }

  @Post('device-readings')
  ingestDeviceReading(
    @Body() dto: CreateSensorReadingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordReading(dto, user);
  }

  @Post('sensors/weather')
  recordWeather(
    @Body() dto: CreateWeatherRecordDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordWeather(dto, user);
  }
}
