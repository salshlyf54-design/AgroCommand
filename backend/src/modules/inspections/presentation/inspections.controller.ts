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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageQualityStatus, ImageSourceType } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { CreateInspectionDto, UpdateInspectionDto } from '../application/dto/inspection.dto';
import { InspectionsService, UploadedImageFile } from '../application/inspections.service';

@Controller('inspections')
@UseGuards(JwtAuthGuard)
export class InspectionsController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  @Get('symptoms-catalog')
  getSymptomCatalog() {
    return this.inspectionsService.getSymptomCatalog();
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('zoneId') zoneId?: string,
    @Query('treeId') treeId?: string,
    @Query('search') search?: string,
  ) {
    return this.inspectionsService.findAll(user, { farmId, zoneId, treeId, search });
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inspectionsService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateInspectionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.inspectionsService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInspectionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inspectionsService.update(id, dto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inspectionsService.remove(id, user);
  }

  // Matches PDF API contract POST /api/v1/inspections/:id/images (p. 27)
  @Post(':id/images')
  @UseInterceptors(FileInterceptor('file'))
  uploadImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedImageFile,
    @Body('source') source: ImageSourceType | undefined,
    @Body('qualityNotes') qualityNotes: string | undefined,
    @Body('missionId') missionId: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inspectionsService.attachImage(id, file, { source, qualityNotes, missionId }, user);
  }

  @Patch('images/:imageId/quality')
  reviewImageQuality(
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @Body('qualityStatus') qualityStatus: ImageQualityStatus,
    @Body('qualityNotes') qualityNotes: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inspectionsService.updateImageQuality(imageId, qualityStatus, qualityNotes, user);
  }
}
