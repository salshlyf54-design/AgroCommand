import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailDeliveryStatus } from '@prisma/client';
import * as net from 'net';
import * as tls from 'tls';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

export interface SendEmailInput {
  farmId?: string | null;
  triggeredById?: string | null;
  recipientEmail: string;
  recipientName?: string | null;
  subject: string;
  bodyText: string;
  eventType:
    | 'CASE_OPENED'
    | 'TASK_ASSIGNED'
    | 'ALERT_ESCALATED'
    | 'REPORT_SHARED'
    | 'TEST_EMAIL';
  resourceType?: string;
  resourceId?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private buildArabicHtml(subject: string, recipientName: string | null | undefined, bodyText: string): string {
    const safeSub = subject.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeBody = bodyText
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const greeting = recipientName ? `مرحبًا ${recipientName}،` : 'مرحبًا،';
    return `<!doctype html>
<html lang="ar" dir="rtl"><body style="font-family:Tahoma,Arial,sans-serif;background:#F4F7F5;padding:24px;color:#11281B">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:14px;border:1px solid #DCE8E1;overflow:hidden">
    <div style="background:#123524;color:#FFFFFF;padding:18px 22px">
      <strong style="font-size:18px;color:#84BB68">AgroCommand</strong>
      <div style="font-size:14px;margin-top:4px">${safeSub}</div>
    </div>
    <div style="padding:20px 22px;line-height:1.8;font-size:14px">
      <p style="margin-top:0"><strong>${greeting}</strong></p>
      <p>${safeBody}</p>
    </div>
    <div style="background:#F4FAF6;padding:12px 22px;font-size:12px;color:#5A7265;border-top:1px solid #DCE8E1">
      إشعار آلي من منصة AgroCommand لإدارة ومراقبة مزارع الليمون.
    </div>
  </div>
</body></html>`;
  }

  private async trySmtpDeliver(
    host: string,
    port: number,
    secure: boolean,
    user: string | undefined,
    pass: string | undefined,
    from: string,
    to: string,
    subject: string,
    bodyText: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket: net.Socket | tls.TLSSocket = secure
        ? tls.connect({ host, port, rejectUnauthorized: false })
        : net.createConnection({ host, port });

      socket.setTimeout(5000, () => {
        socket.destroy();
        reject(new Error('SMTP connection timeout'));
      });

      const msgId = `<agro-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@agrocommand.local>`;
      const steps: string[] = [`EHLO agrocommand.local`];
      if (user && pass) {
        steps.push('AUTH LOGIN');
        steps.push(Buffer.from(user).toString('base64'));
        steps.push(Buffer.from(pass).toString('base64'));
      }
      const encodedSub = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
      const mimeData = [
        `From: AgroCommand <${from}>`,
        `To: <${to}>`,
        `Subject: ${encodedSub}`,
        `Message-ID: ${msgId}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/plain; charset=UTF-8`,
        `Content-Transfer-Encoding: base64`,
        ``,
        Buffer.from(bodyText, 'utf8').toString('base64'),
        `.`,
      ].join('\r\n');

      steps.push(`MAIL FROM:<${from}>`);
      steps.push(`RCPT TO:<${to}>`);
      steps.push('DATA');
      steps.push(mimeData);
      steps.push('QUIT');

      let stepIdx = 0;
      let buffer = '';

      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        if (!buffer.endsWith('\n')) return;
        const lines = buffer.trim().split('\n');
        const last = lines[lines.length - 1];
        if (!/^\d{3} /.test(last)) return;
        const code = Number(last.slice(0, 3));
        buffer = '';

        if (code >= 400) {
          socket.destroy();
          reject(new Error(`SMTP error ${code}: ${last}`));
          return;
        }
        if (stepIdx < steps.length) {
          const cmd = steps[stepIdx++];
          socket.write(`${cmd}\r\n`);
        } else {
          socket.end();
          resolve(msgId);
        }
      });

      socket.on('error', (err) => reject(err));
    });
  }

  async send(input: SendEmailInput) {
    const smtpHost = (this.config.get<string>('SMTP_HOST') || '').trim();
    const smtpPort = Number(this.config.get<string>('SMTP_PORT') || 587);
    const smtpSecure = (this.config.get<string>('SMTP_SECURE') || 'false') === 'true';
    const smtpUser = this.config.get<string>('SMTP_USER');
    const smtpPass = this.config.get<string>('SMTP_PASS');
    const smtpFrom = this.config.get<string>('SMTP_FROM') || 'noreply@agrocommand.local';

    const bodyHtml = this.buildArabicHtml(input.subject, input.recipientName, input.bodyText);
    let status: EmailDeliveryStatus = EmailDeliveryStatus.SIMULATED_OUTBOX;
    let providerMessageId: string | null = `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    let errorMessage: string | null = null;
    let sentAt: Date | null = new Date();

    if (smtpHost) {
      try {
        providerMessageId = await this.trySmtpDeliver(
          smtpHost,
          smtpPort,
          smtpSecure,
          smtpUser,
          smtpPass,
          smtpFrom,
          input.recipientEmail,
          input.subject,
          input.bodyText,
        );
        status = EmailDeliveryStatus.SENT_SMTP;
      } catch (err: any) {
        this.logger.warn(`SMTP send failed, recorded in local outbox: ${err?.message || err}`);
        status = EmailDeliveryStatus.SIMULATED_OUTBOX;
        errorMessage = `SMTP fallback to local outbox: ${err?.message || 'unreachable'}`;
      }
    }

    const saved = await this.prisma.emailNotification.create({
      data: {
        farmId: input.farmId ?? null,
        triggeredById: input.triggeredById ?? null,
        recipientEmail: input.recipientEmail.trim().toLowerCase(),
        recipientName: input.recipientName ?? null,
        subject: input.subject.trim(),
        bodyText: input.bodyText.trim(),
        bodyHtml,
        eventType: input.eventType,
        resourceType: input.resourceType ?? null,
        resourceId: input.resourceId ?? null,
        status,
        providerMessageId,
        errorMessage,
        sentAt,
      },
      include: {
        farm: { select: { id: true, name: true } },
        triggeredBy: { select: { id: true, fullName: true } },
      },
    });

    if (input.triggeredById) {
      await this.audit.log({
        actorId: input.triggeredById,
        farmId: input.farmId ?? null,
        action: 'SEND_EMAIL_NOTIFICATION',
        resourceType: 'EmailNotification',
        resourceId: saved.id,
        details: {
          recipientEmail: saved.recipientEmail,
          eventType: saved.eventType,
          status: saved.status,
        },
      });
    }

    return saved;
  }

  async notifyFarmOwner(params: {
    farmId: string;
    triggeredById: string;
    subject: string;
    bodyText: string;
    eventType: SendEmailInput['eventType'];
    resourceType?: string;
    resourceId?: string;
  }) {
    const farm = await this.prisma.farm.findUnique({
      where: { id: params.farmId },
      include: { owner: { select: { email: true, fullName: true } } },
    });
    if (!farm?.owner?.email) return null;

    return this.send({
      farmId: params.farmId,
      triggeredById: params.triggeredById,
      recipientEmail: farm.owner.email,
      recipientName: farm.owner.fullName,
      subject: params.subject,
      bodyText: params.bodyText,
      eventType: params.eventType,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
    });
  }
}
