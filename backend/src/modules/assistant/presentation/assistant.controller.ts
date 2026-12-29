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
  CreateKnowledgeArticleDto,
  SendChatMessageDto,
  UpdateArticleApprovalDto,
} from '../application/dto/assistant.dto';
import { AssistantService } from '../application/assistant.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly service: AssistantService) {}

  @Get('assistant/knowledge')
  listKnowledge(
    @Query('search') search?: string,
    @Query('includeDrafts') includeDrafts?: string,
  ) {
    return this.service.listKnowledge(search, includeDrafts === 'true');
  }

  @Post('assistant/knowledge')
  createKnowledge(
    @Body() dto: CreateKnowledgeArticleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createKnowledgeArticle(dto, user);
  }

  @Patch('assistant/knowledge/:id/approval')
  updateApproval(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateArticleApprovalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateArticleApproval(id, dto, user);
  }

  @Get('assistant/messages')
  listMessages(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listMessages(user);
  }

  @Post('assistant/messages')
  sendAssistantMessage(
    @Body() dto: SendChatMessageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.sendMessage(dto, user);
  }

  // Matches PDF API contract POST /api/v1/chat/messages (p. 27)
  @Post('chat/messages')
  sendChatMessage(
    @Body() dto: SendChatMessageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.sendMessage(dto, user);
  }
}
