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
import { CaseFollowUpStatus, PriorityLevel } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import {
  CloseCaseDto,
  CreateCaseDto,
  CreateFollowUpDto,
  CreateRecommendationDto,
  ReopenCaseDto,
  ReviewRecommendationDto,
  UpdateCaseDto,
} from '../application/dto/case.dto';
import { CasesService } from '../application/cases.service';

@Controller('cases')
@UseGuards(JwtAuthGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('followUpStatus') followUpStatus?: CaseFollowUpStatus,
    @Query('priority') priority?: PriorityLevel,
    @Query('search') search?: string,
  ) {
    return this.casesService.findAll(user, { farmId, followUpStatus, priority, search });
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateCaseDto, @CurrentUser() user: AuthenticatedUser) {
    return this.casesService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCaseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.update(id, dto, user);
  }

  @Post(':id/close')
  closeCase(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseCaseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.closeCase(id, dto, user);
  }

  @Post(':id/reopen')
  reopenCase(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReopenCaseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.reopenCase(id, dto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.remove(id, user);
  }

  @Post(':id/recommendations')
  addRecommendation(
    @Param('id', ParseUUIDPipe) caseId: string,
    @Body() dto: CreateRecommendationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.addRecommendation(caseId, dto, user);
  }

  @Patch(':id/recommendations/:recId/review')
  reviewRecommendation(
    @Param('id', ParseUUIDPipe) caseId: string,
    @Param('recId', ParseUUIDPipe) recId: string,
    @Body() dto: ReviewRecommendationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.reviewRecommendation(caseId, recId, dto, user);
  }

  @Post(':id/follow-ups')
  addFollowUp(
    @Param('id', ParseUUIDPipe) caseId: string,
    @Body() dto: CreateFollowUpDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.casesService.addFollowUp(caseId, dto, user);
  }
}
