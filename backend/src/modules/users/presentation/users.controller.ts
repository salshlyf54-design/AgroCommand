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
import { AccountStatus, SystemRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { RequireSystemRoles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { SystemRolesGuard } from '../../../common/guards/system-roles.guard';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AssignMembershipDto, CreateUserDto, UpdateUserDto } from '../application/dto/user.dto';
import { UsersService } from '../application/users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, SystemRolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequireSystemRoles(SystemRole.ADMIN)
  findAll(
    @Query('search') search?: string,
    @Query('status') status?: AccountStatus,
  ) {
    return this.usersService.findAll(search, status);
  }

  @Get('farm/:farmId/members')
  listFarmMembers(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.usersService.listFarmMembers(farmId, user);
  }

  @Get(':id')
  @RequireSystemRoles(SystemRole.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @RequireSystemRoles(SystemRole.ADMIN)
  create(@Body() dto: CreateUserDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.usersService.create(dto, actor);
  }

  @Patch(':id')
  @RequireSystemRoles(SystemRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.update(id, dto, actor);
  }

  @Patch(':id/status')
  @RequireSystemRoles(SystemRole.ADMIN)
  toggleStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: AccountStatus,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.toggleStatus(id, status, actor);
  }

  @Post(':id/memberships')
  @RequireSystemRoles(SystemRole.ADMIN)
  assignMembership(
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() dto: AssignMembershipDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.assignMembership(userId, dto, actor);
  }
}
