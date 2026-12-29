import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { ArticleApprovalStatus } from '@prisma/client';

export class SendChatMessageDto {
  @IsString()
  @MinLength(2)
  message: string;

  @IsOptional()
  @IsUUID()
  farmId?: string;
}

export class CreateKnowledgeArticleDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @MinLength(2)
  topic: string;

  @IsString()
  @MinLength(10)
  summary: string;

  @IsString()
  @MinLength(20)
  content: string;

  @IsString()
  @MinLength(5)
  scientificSource: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class UpdateArticleApprovalDto {
  @IsEnum(ArticleApprovalStatus)
  approvalStatus: ArticleApprovalStatus;
}
