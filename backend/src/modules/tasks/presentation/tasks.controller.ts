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
import { TaskStatus } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { CreateFarmOperationDto, CreateTaskDto, UpdateTaskDto } from '../application/dto/task.dto';
import { TasksService } from '../application/tasks.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('operations/list')
  listOperations(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
  ) {
    return this.tasksService.listOperations(user, farmId);
  }

  @Post('operations')
  createOperation(
    @Body() dto: CreateFarmOperationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.createOperation(dto, user);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('farmId') farmId?: string,
    @Query('caseId') caseId?: string,
    @Query('status') status?: TaskStatus,
    @Query('search') search?: string,
  ) {
    return this.tasksService.findAll(user, { farmId, caseId, status, search });
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.update(id, dto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.remove(id, user);
  }
}
