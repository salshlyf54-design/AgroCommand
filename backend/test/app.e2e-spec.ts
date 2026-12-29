import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { securityHeadersMiddleware } from '../src/common/middleware/security-headers.middleware';

jest.setTimeout(30000);

describe('AgroCommand End-to-End Integration & Security Suite', () => {
  let app: INestApplication;

  let adminToken: string;
  let supervisorNorthToken: string;
  let ownerNorthToken: string;
  let ownerValleyToken: string;

  let northFarmId: string;
  let northZoneId: string;
  let northTreeId: string;
  let createdInspectionId: string;
  let createdCaseId: string;
  let createdTaskId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.getHttpAdapter().getInstance().disable('x-powered-by');
    app.use(securityHeadersMiddleware);
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  }, 30000);

  describe('1. Authentication & Security Rules (Course Req 4.2 & 11.3)', () => {
    it('rejects unauthenticated access to protected endpoints with 401', async () => {
      await request(app.getHttpServer()).get('/api/v1/farms').expect(401);
    });

    it('rejects invalid token with 401', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/farms')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);
    });

    it('rejects wrong password with 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'supervisor.north@agrocommand.local', password: 'WrongPassword!' })
        .expect(401);
    });

    it('rejects disabled account with 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'disabled@agrocommand.local', password: 'Disabled@123' })
        .expect(401);
    });

    it('logs in Admin, Supervisor, Owner (North), and Owner (Valley) without exposing passwordHash', async () => {
      const loginAs = async (email: string, password: string) => {
        const res = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200);
        expect(res.body.accessToken).toBeDefined();
        expect(res.body.user.passwordHash).toBeUndefined();
        return res.body.accessToken as string;
      };

      adminToken = await loginAs('admin@agrocommand.local', 'Admin@123');
      supervisorNorthToken = await loginAs('supervisor.north@agrocommand.local', 'Super@123');
      ownerNorthToken = await loginAs('owner.north@agrocommand.local', 'Owner@123');
      ownerValleyToken = await loginAs('owner.valley@agrocommand.local', 'Owner@123');
    });

    it('blocks non-admin from accessing /users with 403', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(403);
    });

    it('allows admin to list users without password hashes', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(5);
      for (const u of res.body) {
        expect(u.passwordHash).toBeUndefined();
      }
    });
  });

  describe('2. Input Validation Rules (Course Req 11.2)', () => {
    it('rejects empty required fields with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/inspections')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({})
        .expect(400);
    });

    it('rejects invalid UUID identifier with 400', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/cases/not-a-valid-uuid')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(400);
    });
  });

  describe('3. Core Lemon Tree Journey + Cross-Farm Isolation + Close Case Preservation', () => {
    it('loads authorized farm, zone, and tree for Supervisor', async () => {
      const farmsRes = await request(app.getHttpServer())
        .get('/api/v1/farms')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(200);
      expect(farmsRes.body.length).toBe(1);
      northFarmId = farmsRes.body[0].id;

      const zonesRes = await request(app.getHttpServer())
        .get(`/api/v1/zones?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(200);
      northZoneId = zonesRes.body[0].id;

      const treesRes = await request(app.getHttpServer())
        .get(`/api/v1/trees?farmId=${northFarmId}&zoneId=${northZoneId}`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(200);
      northTreeId = treesRes.body[0].id;
    });

    it('Supervisor records text observation «اصفرار الأوراق» without image or AI diagnosis', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/inspections')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({
          farmId: northFarmId,
          zoneId: northZoneId,
          treeId: northTreeId,
          method: 'MANUAL_OBSERVATION',
          observationText: 'اصفرار الأوراق — اختبار تلقائي شامل',
          symptoms: ['اصفرار الأوراق'],
          severityEstimate: 'HIGH',
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.observationText).toContain('اصفرار الأوراق');
      expect(res.body.imageRef).toBeNull();
      createdInspectionId = res.body.id;
    });

    it('Supervisor opens Agricultural Case directly from observation (no diagnosisRef required)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/cases')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({
          farmId: northFarmId,
          zoneId: northZoneId,
          treeId: northTreeId,
          inspectionId: createdInspectionId,
          title: 'حالة متابعة اصفرار الأوراق (E2E)',
          description: 'فُتحت من ملاحظة نصية بدون صورة أو تشخيص آلي.',
          sourceType: 'OBSERVATION',
          priority: 'HIGH',
          healthStatus: 'WARNING',
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.diagnosisRef).toBeNull();
      expect(res.body.followUpStatus).toBe('OPEN');
      createdCaseId = res.body.id;
    });

    it('Supervisor assigns a follow-up task with due date and logs follow-up review', async () => {
      const dueDate = new Date(Date.now() + 5 * 86400000).toISOString();
      const taskRes = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({
          caseId: createdCaseId,
          title: 'إعادة معاينة الشجرة بعد ضبط الري',
          dueDate,
        })
        .expect(201);

      createdTaskId = taskRes.body.id;
      expect(createdTaskId).toBeDefined();

      const followUpRes = await request(app.getHttpServer())
        .post(`/api/v1/cases/${createdCaseId}/follow-ups`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({
          comparisonNotes: 'تمت إعادة المعاينة ولوحظ تحسن تدريجي في لون الأوراق الجديدة.',
          outcome: 'IMPROVED',
        })
        .expect(201);

      expect(followUpRes.body.outcome).toBe('IMPROVED');
    });

    it('Authorized Owner (North) reads the case, observation, task, and follow-up result', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/cases/${createdCaseId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      expect(res.body.inspection.observationText).toContain('اصفرار الأوراق');
      expect(res.body.tasks.length).toBe(1);
      expect(res.body.followUps.length).toBe(1);
    });

    it('Unauthorized Owner from another farm (Valley) is BLOCKED with 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/cases/${createdCaseId}`)
        .set('Authorization', `Bearer ${ownerValleyToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get(`/api/v1/inspections/${createdInspectionId}`)
        .set('Authorization', `Bearer ${ownerValleyToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get(`/api/v1/farms/${northFarmId}`)
        .set('Authorization', `Bearer ${ownerValleyToken}`)
        .expect(403);
    });

    it('Closing the case reduces Open Cases count on Owner Dashboard while keeping follow-up history intact', async () => {
      const beforeDash = await request(app.getHttpServer())
        .get(`/api/v1/dashboard/summary?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      const openBefore = beforeDash.body.metrics.openCasesCount as number;
      const closedBefore = beforeDash.body.metrics.closedCasesCount as number;

      await request(app.getHttpServer())
        .post(`/api/v1/cases/${createdCaseId}/close`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .send({
          closeReason: 'تحسنت حالة الشجرة بعد إعادة المعاينة الميدانية.',
          finalHealthStatus: 'HEALTHY',
        })
        .expect(201);

      const afterDash = await request(app.getHttpServer())
        .get(`/api/v1/dashboard/summary?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      expect(afterDash.body.metrics.openCasesCount).toBe(openBefore - 1);
      expect(afterDash.body.metrics.closedCasesCount).toBe(closedBefore + 1);

      const closedCaseRes = await request(app.getHttpServer())
        .get(`/api/v1/cases/${createdCaseId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      expect(closedCaseRes.body.followUpStatus).toBe('CLOSED');
      expect(closedCaseRes.body.followUps.length).toBe(1);
      expect(closedCaseRes.body.tasks.length).toBe(1);

      // Clean up test case & inspection so database remains neat
      await request(app.getHttpServer())
        .delete(`/api/v1/cases/${createdCaseId}`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .delete(`/api/v1/inspections/${createdInspectionId}`)
        .set('Authorization', `Bearer ${supervisorNorthToken}`)
        .expect(200);
    });
  });

  describe('4. Section 18.2 Bonus Controls: OWASP Headers, Rate Limit (429), Email Notifications & Native Excel (.xlsx)', () => {
    it('Attaches OWASP security headers and removes X-Powered-By', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    });

    it('Sends & persists email notifications (outbox/SMTP) scoped by farm and exports native .xlsx Excel workbook', async () => {
      const sent = await request(app.getHttpServer())
        .post('/api/v1/reports/emails/test')
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .send({ farmId: northFarmId, subject: 'اختبار بريد AgroCommand' })
        .expect(201);

      expect(sent.body.recipientEmail).toBe('owner.north@agrocommand.local');
      expect(['SENT_SMTP', 'SIMULATED_OUTBOX']).toContain(sent.body.status);

      const listRes = await request(app.getHttpServer())
        .get(`/api/v1/reports/emails/list?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      expect(Array.isArray(listRes.body)).toBe(true);
      expect(listRes.body.length).toBeGreaterThanOrEqual(1);

      // Valley owner blocked from NorthFarm email logs (403)
      await request(app.getHttpServer())
        .get(`/api/v1/reports/emails/list?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${ownerValleyToken}`)
        .expect(403);

      // Export native multi-sheet .xlsx workbook for an existing NorthFarm report
      const reps = await request(app.getHttpServer())
        .get(`/api/v1/reports?farmId=${northFarmId}`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .expect(200);

      expect(reps.body.length).toBeGreaterThan(0);
      const reportId = reps.body[0].id as string;

      const xlsxRes = await request(app.getHttpServer())
        .get(`/api/v1/reports/${reportId}/export/xlsx`)
        .set('Authorization', `Bearer ${ownerNorthToken}`)
        .buffer(true)
        .parse((res, cb) => {
          const chunks: Buffer[] = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => cb(null, Buffer.concat(chunks)));
        })
        .expect(200);

      expect(xlsxRes.headers['content-type']).toContain(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect((xlsxRes.body as Buffer)[0]).toBe(0x50); // 'P'
      expect((xlsxRes.body as Buffer)[1]).toBe(0x4b); // 'K'
    });

    it('Enforces brute-force rate limiting (429 Too Many Requests) on POST /api/v1/auth/login', async () => {
      const targetEmail = `ratelimit.test.${Date.now()}@agrocommand.local`;
      const maxAttempts = Number(process.env.AUTH_RATE_LIMIT_MAX || 12);

      for (let i = 0; i < maxAttempts; i++) {
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email: targetEmail, password: 'WrongPassword!123' })
          .expect(401);
      }

      const blocked = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: targetEmail, password: 'WrongPassword!123' })
        .expect(429);

      expect(blocked.headers['retry-after']).toBeDefined();
      expect(blocked.headers['x-ratelimit-remaining']).toBe('0');
    });
  });
});
