import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ArticleApprovalStatus,
  CaseFollowUpStatus,
  ChatRole,
  FarmRole,
  SystemRole,
} from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  CreateKnowledgeArticleDto,
  SendChatMessageDto,
  UpdateArticleApprovalDto,
} from './dto/assistant.dto';

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async listKnowledge(search?: string, includeDrafts = false) {
    return this.prisma.knowledgeArticle.findMany({
      where: {
        ...(includeDrafts ? {} : { approvalStatus: ArticleApprovalStatus.APPROVED }),
        ...(search?.trim()
          ? {
              OR: [
                { title: { contains: search.trim(), mode: 'insensitive' } },
                { topic: { contains: search.trim(), mode: 'insensitive' } },
                { summary: { contains: search.trim(), mode: 'insensitive' } },
                { content: { contains: search.trim(), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        approvedBy: { select: { id: true, fullName: true } },
      },
      orderBy: [{ code: 'asc' }],
    });
  }

  async createKnowledgeArticle(dto: CreateKnowledgeArticleDto, user: AuthenticatedUser) {
    const canApprove =
      user.systemRole === SystemRole.ADMIN ||
      user.memberships.some((m) => m.role === FarmRole.REVIEWER || m.role === FarmRole.OWNER);

    const count = await this.prisma.knowledgeArticle.count();
    const code = `KA-${String(count + 1).padStart(3, '0')}`;

    const article = await this.prisma.knowledgeArticle.create({
      data: {
        code,
        title: dto.title.trim(),
        topic: dto.topic.trim(),
        summary: dto.summary.trim(),
        content: dto.content.trim(),
        scientificSource: dto.scientificSource.trim(),
        keywords: dto.keywords ?? [],
        imageUrl: dto.imageUrl?.trim() || '/images/disease-healthy.jpg',
        version: 1,
        approvalStatus: canApprove ? ArticleApprovalStatus.APPROVED : ArticleApprovalStatus.DRAFT,
        approvedById: canApprove ? user.id : null,
      },
      include: {
        approvedBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'KNOWLEDGE_ARTICLE_CREATED',
      resourceType: 'KnowledgeArticle',
      resourceId: article.id,
      details: { code: article.code, status: article.approvalStatus },
    });

    return article;
  }

  async updateArticleApproval(
    id: string,
    dto: UpdateArticleApprovalDto,
    user: AuthenticatedUser,
  ) {
    const isAllowed =
      user.systemRole === SystemRole.ADMIN ||
      user.memberships.some((m) => m.role === FarmRole.REVIEWER);
    if (!isAllowed) {
      throw new ForbiddenException(
        'اعتماد أو أرشفة مواد قاعدة المعرفة الزراعية محصور بمدير النظام أو المراجع الزراعي المخوّل.',
      );
    }

    const existing = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('المادة المعرفية غير موجودة.');

    const updated = await this.prisma.knowledgeArticle.update({
      where: { id },
      data: {
        approvalStatus: dto.approvalStatus,
        version: existing.version + 1,
        approvedById: dto.approvalStatus === ArticleApprovalStatus.APPROVED ? user.id : existing.approvedById,
      },
      include: {
        approvedBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      action: 'KNOWLEDGE_ARTICLE_REVIEWED',
      resourceType: 'KnowledgeArticle',
      resourceId: id,
      details: { approvalStatus: dto.approvalStatus, version: updated.version },
    });

    return updated;
  }

  async listMessages(user: AuthenticatedUser) {
    return this.prisma.chatMessage.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
      take: 40,
    });
  }

  /**
   * Grounded Arabic Agronomy Assistant (M13 / FR-32).
   * Strictly constrained to Approved KnowledgeArticles + the user's authorized farm context ONLY.
   */
  async sendMessage(dto: SendChatMessageDto, user: AuthenticatedUser) {
    let farmFilter: any = {};
    let resolvedFarmId: string | null = null;

    if (dto.farmId) {
      await this.farmAccess.assertFarmAccess(user, dto.farmId);
      farmFilter = { farmId: dto.farmId };
      resolvedFarmId = dto.farmId;
    } else {
      const authorizedIds = await this.farmAccess.getAuthorizedFarmIds(user);
      if (authorizedIds !== null) {
        farmFilter = { farmId: { in: authorizedIds } };
        resolvedFarmId = authorizedIds[0] ?? null;
      }
    }

    // Save user message
    const userMsg = await this.prisma.chatMessage.create({
      data: {
        farmId: resolvedFarmId,
        userId: user.id,
        role: ChatRole.USER,
        messageText: dto.message.trim(),
      },
    });

    // Retrieve strictly APPROVED knowledge articles + live authorized farm context
    const [approvedArticles, openCases, latestReadings, latestMissions] = await Promise.all([
      this.prisma.knowledgeArticle.findMany({
        where: { approvalStatus: ArticleApprovalStatus.APPROVED },
      }),
      this.prisma.agriculturalCase.findMany({
        where: { ...farmFilter, followUpStatus: { not: CaseFollowUpStatus.CLOSED } },
        include: {
          zone: { select: { code: true } },
          tree: { select: { treeCode: true } },
        },
        orderBy: [{ priority: 'desc' }, { openedAt: 'desc' }],
        take: 4,
      }),
      this.prisma.sensorReading.findMany({
        where: farmFilter,
        include: { zone: { select: { code: true, name: true } } },
        orderBy: { measuredAt: 'desc' },
        take: 6,
      }),
      this.prisma.droneMission.findMany({
        where: farmFilter,
        include: { zone: { select: { code: true } } },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
    ]);

    const queryLower = dto.message.trim().toLowerCase();
    const tokens = queryLower
      .split(/[\s،؟.,!/-]+/)
      .filter((t) => t.length >= 2);

    // Score approved knowledge articles
    const scoredArticles = approvedArticles
      .map((art) => {
        let score = 0;
        const haystack = `${art.title} ${art.topic} ${art.summary} ${art.content}`.toLowerCase();
        for (const kw of art.keywords) {
          if (queryLower.includes(kw.toLowerCase())) score += 4;
        }
        for (const tok of tokens) {
          if (haystack.includes(tok)) score += 1;
        }
        return { art, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    const asksFarmStatus =
      /مزرع|رطوب|حساس|ترب|حال|أولوي|اولوي|قطاع|درون|طيران|مهم|اليوم|وضع/.test(queryLower);

    const sections: string[] = [];
    const citations: Array<{ code: string; title: string; source: string; type: string }> = [];

    if (scoredArticles.length > 0) {
      for (const { art } of scoredArticles) {
        sections.push(`📘 **${art.title}** (${art.code} · v${art.version}):\n${art.content}`);
        citations.push({
          code: art.code,
          title: art.title,
          source: art.scientificSource,
          type: 'KNOWLEDGE_ARTICLE',
        });
      }
    }

    if (asksFarmStatus || scoredArticles.length === 0) {
      // Build live farm context strictly from authorized farm records
      const zoneMoistureMap = new Map<string, string>();
      for (const r of latestReadings) {
        if (!zoneMoistureMap.has(r.zone.code) && r.soilMoisturePct !== null) {
          zoneMoistureMap.set(
            r.zone.code,
            `${r.zone.code}: رطوبة ${Number(r.soilMoisturePct)}% (pH ${r.soilPh !== null ? Number(r.soilPh) : '—'})`,
          );
        }
      }

      const contextLines: string[] = [];
      if (openCases.length > 0) {
        const casesTxt = openCases
          .map((c) => `• ${c.caseCode} (${c.zone.code}${c.tree ? ` / ${c.tree.treeCode}` : ''}): ${c.title}`)
          .join('\n');
        contextLines.push(`🌿 **الحالات المفتوحة ذات الأولوية في مزارعك المخوّلة (${openCases.length}):**\n${casesTxt}`);
      } else {
        contextLines.push('🌿 لا توجد حالات زراعية مفتوحة حاليًا ضمن مزارعك المخوّلة.');
      }

      if (zoneMoistureMap.size > 0) {
        contextLines.push(`💧 **أحدث قراءات حساسات التربة الحية:**\n${Array.from(zoneMoistureMap.values()).join(' · ')}`);
      }

      if (latestMissions.length > 0) {
        const mTxt = latestMissions
          .map((m) => `${m.missionCode} (${m.zone.code}: ${m.status})`)
          .join(' · ');
        contextLines.push(`🚁 **أحدث مهام الطيران المسحي:** ${mTxt}`);
      }

      sections.push(contextLines.join('\n\n'));
      citations.push({
        code: 'LIVE-DB',
        title: 'سياق مزارعك المخوّلة في PostgreSQL',
        source: 'AgroCommand Authorized Farm Scope',
        type: 'FARM_CONTEXT',
      });
    }

    if (scoredArticles.length === 0 && !asksFarmStatus) {
      sections.unshift(
        'لم أعثر على مادة معتمدة مطابقة حرفيًا لهذا السؤال في قاعدة المعرفة الحالية؛ إليك ملخص الحالة الحية لمزارعك المخوّلة، ويمكنك السؤال عن: **اصفرار الأوراق**، **تبقّع الحمضيات**، **صانعة الأنفاق**، **البسيلا**، **رطوبة التربة والري (FAO 56)**، أو **جاهزية مهام الدرون**.',
      );
    }

    sections.push(
      '⚠️ *ملاحظة السلامة الزراعية: الإرشادات استرشادية ومبنية على المراجع المعتمدة وسجلات مزرعتك فقط؛ لا تُطبّق أي وصفة كيميائية قبل المعاينة الميدانية وموافقة المختص.*',
    );

    const assistantMsg = await this.prisma.chatMessage.create({
      data: {
        farmId: resolvedFarmId,
        userId: user.id,
        role: ChatRole.ASSISTANT,
        messageText: sections.join('\n\n'),
        citationsJson: citations,
      },
    });

    return {
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    };
  }
}
