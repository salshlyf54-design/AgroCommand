import {
  PrismaClient,
  SystemRole,
  AccountStatus,
  FarmRole,
  MembershipStatus,
  HealthStatus,
  InspectionMethod,
  PriorityLevel,
  CaseSourceType,
  CaseFollowUpStatus,
  ReviewStatus,
  TaskStatus,
  FollowUpOutcome,
  OperationType,
  AlertStatus,
  SensorDeviceType,
  SensorDeviceStatus,
  ReadingQualityFlag,
  WeatherRecordType,
  DroneMissionStatus,
  ImageSourceType,
  ImageQualityStatus,
  ArticleApprovalStatus,
  ChatRole,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysAgo(days: number, hour = 9): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d;
}

async function ensureInspection(data: {
  farmId: string;
  zoneId: string;
  treeId?: string;
  inspectorId: string;
  method?: InspectionMethod;
  observationText: string;
  symptoms: string[];
  severityEstimate: PriorityLevel;
  capturedAt: Date;
}) {
  const existing = await prisma.inspection.findFirst({
    where: {
      farmId: data.farmId,
      observationText: data.observationText,
    },
  });
  if (existing) return existing;

  return prisma.inspection.create({
    data: {
      farmId: data.farmId,
      zoneId: data.zoneId,
      treeId: data.treeId ?? null,
      inspectorId: data.inspectorId,
      method: data.method ?? InspectionMethod.MANUAL_OBSERVATION,
      observationText: data.observationText,
      symptoms: data.symptoms,
      severityEstimate: data.severityEstimate,
      capturedAt: data.capturedAt,
    },
  });
}

async function main() {
  console.log('Seeding AgroCommand database with comprehensive default operational data...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const ownerHash = await bcrypt.hash('Owner@123', 10);
  const supervisorHash = await bcrypt.hash('Super@123', 10);
  const reviewerHash = await bcrypt.hash('Review@123', 10);
  const disabledHash = await bcrypt.hash('Disabled@123', 10);

  // =========================================================================
  // 1. Default Users (6 accounts covering all roles + disabled test user)
  // =========================================================================
  const admin = await prisma.user.upsert({
    where: { email: 'admin@agrocommand.local' },
    update: {},
    create: {
      email: 'admin@agrocommand.local',
      passwordHash: adminHash,
      fullName: 'أحمد مطر — مدير النظام',
      phone: '777000001',
      systemRole: SystemRole.ADMIN,
      status: AccountStatus.ACTIVE,
    },
  });

  const ownerNorth = await prisma.user.upsert({
    where: { email: 'owner.north@agrocommand.local' },
    update: {},
    create: {
      email: 'owner.north@agrocommand.local',
      passwordHash: ownerHash,
      fullName: 'علي محمد — مالك المزرعة الشمالية',
      phone: '777000002',
      systemRole: SystemRole.USER,
      status: AccountStatus.ACTIVE,
    },
  });

  const supervisorNorth = await prisma.user.upsert({
    where: { email: 'supervisor.north@agrocommand.local' },
    update: {},
    create: {
      email: 'supervisor.north@agrocommand.local',
      passwordHash: supervisorHash,
      fullName: 'أحمد خان — المشرف الزراعي',
      phone: '777000003',
      systemRole: SystemRole.USER,
      status: AccountStatus.ACTIVE,
    },
  });

  const ownerValley = await prisma.user.upsert({
    where: { email: 'owner.valley@agrocommand.local' },
    update: {},
    create: {
      email: 'owner.valley@agrocommand.local',
      passwordHash: ownerHash,
      fullName: 'سالم أحمد — مالك مزرعة الوادي',
      phone: '777000004',
      systemRole: SystemRole.USER,
      status: AccountStatus.ACTIVE,
    },
  });

  const supervisorValley = await prisma.user.upsert({
    where: { email: 'supervisor.valley@agrocommand.local' },
    update: {},
    create: {
      email: 'supervisor.valley@agrocommand.local',
      passwordHash: supervisorHash,
      fullName: 'سارة علي — مشرفة مزرعة الوادي',
      phone: '777000005',
      systemRole: SystemRole.USER,
      status: AccountStatus.ACTIVE,
    },
  });

  const reviewerNorth = await prisma.user.upsert({
    where: { email: 'reviewer.north@agrocommand.local' },
    update: {},
    create: {
      email: 'reviewer.north@agrocommand.local',
      passwordHash: reviewerHash,
      fullName: 'د. طارق الحداد — المراجع الزراعي المخوّل',
      phone: '777000006',
      systemRole: SystemRole.USER,
      status: AccountStatus.ACTIVE,
    },
  });

  await prisma.user.upsert({
    where: { email: 'disabled@agrocommand.local' },
    update: {},
    create: {
      email: 'disabled@agrocommand.local',
      passwordHash: disabledHash,
      fullName: 'حساب معطّل للاختبار',
      phone: '777000009',
      systemRole: SystemRole.USER,
      status: AccountStatus.DISABLED,
    },
  });

  // =========================================================================
  // 2. Farms (2 completely isolated farms for security & RBAC validation)
  // =========================================================================
  let northFarm = await prisma.farm.findFirst({
    where: { name: 'مزرعة الليمون الشمالية' },
  });
  if (!northFarm) {
    northFarm = await prisma.farm.create({
      data: {
        name: 'مزرعة الليمون الشمالية',
        location: 'اليمن — محافظة الحديدة',
        areaHectares: 4.8,
        irrigationSystem: 'ري بالتنقيط',
        notes: 'مزرعة الليمون المرجعية لمتابعة صحة الأشجار والقطاعات والحالات الميدانية.',
        ownerId: ownerNorth.id,
      },
    });
  }

  let valleyFarm = await prisma.farm.findFirst({
    where: { name: 'مزرعة الوادي لليمون' },
  });
  if (!valleyFarm) {
    valleyFarm = await prisma.farm.create({
      data: {
        name: 'مزرعة الوادي لليمون',
        location: 'اليمن — محافظة الحديدة (الوادي الجنوبي)',
        areaHectares: 3.2,
        irrigationSystem: 'ري بالتنقيط',
        notes: 'مزرعة مستقلة لاختبار عزل البيانات والصلاحيات بين المزارع.',
        ownerId: ownerValley.id,
      },
    });
  }

  // =========================================================================
  // 3. Memberships (Strict farm-scoped access)
  // =========================================================================
  const memberships = [
    { userId: ownerNorth.id, farmId: northFarm.id, role: FarmRole.OWNER },
    { userId: supervisorNorth.id, farmId: northFarm.id, role: FarmRole.SUPERVISOR },
    { userId: reviewerNorth.id, farmId: northFarm.id, role: FarmRole.REVIEWER },
    { userId: ownerValley.id, farmId: valleyFarm.id, role: FarmRole.OWNER },
    { userId: supervisorValley.id, farmId: valleyFarm.id, role: FarmRole.SUPERVISOR },
  ];
  for (const m of memberships) {
    await prisma.farmMembership.upsert({
      where: { userId_farmId: { userId: m.userId, farmId: m.farmId } },
      update: { role: m.role, status: MembershipStatus.ACTIVE },
      create: { ...m, status: MembershipStatus.ACTIVE },
    });
  }

  // =========================================================================
  // 4. Agricultural Zones (Matches Web 1920-7 & Web 1920-6: SQ-01, SQ-03, SQ-07 + Valley SQ-10, SQ-11)
  // =========================================================================
  const zoneSQ01 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: northFarm.id, code: 'SQ-01' } },
    update: { name: 'القطاع الشمالي الشرقي SQ-01', areaSqm: 14200, soilType: 'طميية خصبة جيدة التصريف' },
    create: {
      farmId: northFarm.id,
      code: 'SQ-01',
      name: 'القطاع الشمالي الشرقي SQ-01',
      areaSqm: 14200,
      soilType: 'طميية خصبة جيدة التصريف',
    },
  });

  const zoneSQ03 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: northFarm.id, code: 'SQ-03' } },
    update: { name: 'القطاع الأوسط SQ-03', areaSqm: 9800, soilType: 'طميية متوسطة' },
    create: {
      farmId: northFarm.id,
      code: 'SQ-03',
      name: 'القطاع الأوسط SQ-03',
      areaSqm: 9800,
      soilType: 'طميية متوسطة',
    },
  });

  const zoneSQ07 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: northFarm.id, code: 'SQ-07' } },
    update: { name: 'القطاع الجنوبي الغربي SQ-07', areaSqm: 12500, soilType: 'طميية رملية جيدة التصريف' },
    create: {
      farmId: northFarm.id,
      code: 'SQ-07',
      name: 'القطاع الجنوبي الغربي SQ-07',
      areaSqm: 12500,
      soilType: 'طميية رملية جيدة التصريف',
    },
  });

  const zoneSQ10 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: valleyFarm.id, code: 'SQ-10' } },
    update: {},
    create: {
      farmId: valleyFarm.id,
      code: 'SQ-10',
      name: 'المربع الجنوبي SQ-10',
      areaSqm: 10400,
      soilType: 'رملية طينية',
    },
  });

  const zoneSQ11 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: valleyFarm.id, code: 'SQ-11' } },
    update: {},
    create: {
      farmId: valleyFarm.id,
      code: 'SQ-11',
      name: 'المربع الغربي لوادي الليمون SQ-11',
      areaSqm: 8600,
      soilType: 'طميية رملية',
    },
  });

  // =========================================================================
  // 5. Lemon Trees (21 trees in North Farm + 6 trees in Valley Farm)
  //    Balanced across ages (young <=3, medium 4-7, mature >7) & health statuses
  // =========================================================================
  const northTreesSpec: Array<{
    zoneId: string;
    treeCode: string;
    rowLabel: string;
    positionInRow: string;
    variety: string;
    ageYears: number;
    growthStage: string;
    healthStatus: HealthStatus;
  }> = [
    // SQ-01 (7 trees — ~96% health)
    { zoneId: zoneSQ01.id, treeCode: 'TREE-001', rowLabel: 'الصف 01', positionInRow: 'الموضع 01', variety: 'ليمون بلدي', ageYears: 8.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-002', rowLabel: 'الصف 01', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 8.0, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-003', rowLabel: 'الصف 01', positionInRow: 'الموضع 03', variety: 'ليمون بنزهير', ageYears: 6.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-004', rowLabel: 'الصف 02', positionInRow: 'الموضع 01', variety: 'ليمون بنزهير', ageYears: 5.5, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-005', rowLabel: 'الصف 02', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 2.5, growthStage: 'نمو خضري', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-006', rowLabel: 'الصف 02', positionInRow: 'الموضع 03', variety: 'ليمون بلدي', ageYears: 9.0, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ01.id, treeCode: 'TREE-007', rowLabel: 'الصف 02', positionInRow: 'الموضع 04', variety: 'ليمون بلدي', ageYears: 4.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.ATTENTION },

    // SQ-03 (6 trees — ~88% health)
    { zoneId: zoneSQ03.id, treeCode: 'TREE-111', rowLabel: 'الصف 08', positionInRow: 'الموضع 02', variety: 'ليمون بنزهير', ageYears: 3.0, growthStage: 'نمو خضري', healthStatus: HealthStatus.ATTENTION },
    { zoneId: zoneSQ03.id, treeCode: 'TREE-112', rowLabel: 'الصف 08', positionInRow: 'الموضع 03', variety: 'ليمون بلدي', ageYears: 7.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ03.id, treeCode: 'TREE-113', rowLabel: 'الصف 08', positionInRow: 'الموضع 04', variety: 'ليمون بلدي', ageYears: 5.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ03.id, treeCode: 'TREE-114', rowLabel: 'الصف 09', positionInRow: 'الموضع 01', variety: 'ليمون بنزهير', ageYears: 2.0, growthStage: 'شتلة يافعة', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ03.id, treeCode: 'TREE-115', rowLabel: 'الصف 09', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 8.0, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ03.id, treeCode: 'TREE-116', rowLabel: 'الصف 09', positionInRow: 'الموضع 03', variety: 'ليمون بلدي', ageYears: 6.5, growthStage: 'إثمار نشط', healthStatus: HealthStatus.WARNING },

    // SQ-07 (8 trees — ~74% health, rich interactive map pins for Web 1920-6)
    { zoneId: zoneSQ07.id, treeCode: 'TREE-024', rowLabel: 'الصف 03', positionInRow: 'الموضع 04', variety: 'ليمون بلدي', ageYears: 4.5, growthStage: 'إثمار نشط', healthStatus: HealthStatus.WARNING },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-025', rowLabel: 'الصف 03', positionInRow: 'الموضع 05', variety: 'ليمون بلدي', ageYears: 4.5, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-026', rowLabel: 'الصف 04', positionInRow: 'الموضع 01', variety: 'ليمون بلدي', ageYears: 8.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.CRITICAL },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-027', rowLabel: 'الصف 04', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 6.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.WARNING },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-028', rowLabel: 'الصف 04', positionInRow: 'الموضع 03', variety: 'ليمون بنزهير', ageYears: 2.5, growthStage: 'نمو خضري', healthStatus: HealthStatus.ATTENTION },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-029', rowLabel: 'الصف 05', positionInRow: 'الموضع 01', variety: 'ليمون بلدي', ageYears: 9.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-030', rowLabel: 'الصف 05', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 5.5, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ07.id, treeCode: 'TREE-031', rowLabel: 'الصف 05', positionInRow: 'الموضع 03', variety: 'ليمون بلدي', ageYears: 7.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
  ];

  const treeByCode = new Map<string, { id: string; zoneId: string; treeCode: string }>();

  for (const spec of northTreesSpec) {
    const qrCode = `AGRO-QR-${spec.treeCode}`;
    const tree = await prisma.tree.upsert({
      where: { qrCode },
      update: {},
      create: {
        farmId: northFarm.id,
        zoneId: spec.zoneId,
        treeCode: spec.treeCode,
        qrCode,
        rowLabel: spec.rowLabel,
        positionInRow: spec.positionInRow,
        variety: spec.variety,
        ageYears: spec.ageYears,
        growthStage: spec.growthStage,
        healthStatus: spec.healthStatus,
      },
    });
    treeByCode.set(spec.treeCode, { id: tree.id, zoneId: tree.zoneId, treeCode: tree.treeCode });
  }

  const valleyTreesSpec = [
    { zoneId: zoneSQ10.id, treeCode: 'TREE-201', rowLabel: 'الصف 01', positionInRow: 'الموضع 01', variety: 'ليمون بلدي', ageYears: 5.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ10.id, treeCode: 'TREE-202', rowLabel: 'الصف 01', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 7.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ10.id, treeCode: 'TREE-203', rowLabel: 'الصف 02', positionInRow: 'الموضع 01', variety: 'ليمون بنزهير', ageYears: 2.5, growthStage: 'نمو خضري', healthStatus: HealthStatus.ATTENTION },
    { zoneId: zoneSQ11.id, treeCode: 'TREE-204', rowLabel: 'الصف 01', positionInRow: 'الموضع 01', variety: 'ليمون بلدي', ageYears: 6.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.WARNING },
    { zoneId: zoneSQ11.id, treeCode: 'TREE-205', rowLabel: 'الصف 01', positionInRow: 'الموضع 02', variety: 'ليمون بلدي', ageYears: 8.5, growthStage: 'إثمار كامل', healthStatus: HealthStatus.HEALTHY },
    { zoneId: zoneSQ11.id, treeCode: 'TREE-206', rowLabel: 'الصف 02', positionInRow: 'الموضع 01', variety: 'ليمون بنزهير', ageYears: 4.0, growthStage: 'إثمار نشط', healthStatus: HealthStatus.HEALTHY },
  ];

  for (const spec of valleyTreesSpec) {
    const qrCode = `AGRO-QR-${spec.treeCode}`;
    const tree = await prisma.tree.upsert({
      where: { qrCode },
      update: {},
      create: {
        farmId: valleyFarm.id,
        zoneId: spec.zoneId,
        treeCode: spec.treeCode,
        qrCode,
        rowLabel: spec.rowLabel,
        positionInRow: spec.positionInRow,
        variety: spec.variety,
        ageYears: spec.ageYears,
        growthStage: spec.growthStage,
        healthStatus: spec.healthStatus,
      },
    });
    treeByCode.set(spec.treeCode, { id: tree.id, zoneId: tree.zoneId, treeCode: tree.treeCode });
  }

  const getTree = (code: string) => treeByCode.get(code)!;

  // =========================================================================
  // 6. Field Observations across the last 7 days covering ALL 6 Disease Atlas items
  // =========================================================================
  const obsHealthy1 = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ01.id,
    treeId: getTree('TREE-001').id,
    inspectorId: supervisorNorth.id,
    observationText: 'حالة سليمة ونمو خضري سليم — فحص دوري للقطاع SQ-01: أوراق خضراء لامعة وانتظام ممتاز للري.',
    symptoms: ['حالة سليمة ونمو خضري سليم'],
    severityEstimate: PriorityLevel.LOW,
    capturedAt: daysAgo(6, 8),
  });

  const obsLeafMiner = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ03.id,
    treeId: getTree('TREE-111').id,
    inspectorId: supervisorNorth.id,
    observationText: 'التفاف الأوراق وصانعة الأنفاق — رصد أنفاق فضية متعرجة على النموات الغضّة الحديثة في القطاع الأوسط.',
    symptoms: ['التفاف الأوراق وصانعة الأنفاق'],
    severityEstimate: PriorityLevel.MEDIUM,
    capturedAt: daysAgo(5, 9),
  });

  const obsYellowing = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ07.id,
    treeId: getTree('TREE-027').id,
    inspectorId: supervisorNorth.id,
    observationText: 'اصفرار الأوراق — اصفرار واضح بين العروق على الأوراق الحديثة مع اشتباه نقص الحديد أو إجهاد الري.',
    symptoms: ['اصفرار الأوراق'],
    severityEstimate: PriorityLevel.HIGH,
    capturedAt: daysAgo(4, 10),
  });

  const obsCanker = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ07.id,
    treeId: getTree('TREE-026').id,
    inspectorId: supervisorNorth.id,
    observationText: 'تبقّع الأوراق وتقرح الحمضيات — بقع بنية فلينية بارزة محاطة بهالة صفراء واضحة على الأوراق السفلية في SQ-07.',
    symptoms: ['تبقّع الأوراق وتقرح الحمضيات'],
    severityEstimate: PriorityLevel.CRITICAL,
    capturedAt: daysAgo(3, 8),
  });

  const obsPsyllid = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ03.id,
    treeId: getTree('TREE-116').id,
    inspectorId: supervisorNorth.id,
    observationText: 'البسيلا والحشرات القشرية والندوة العسلية — ملاحظة إفرازات عسلية خفيفة وحوريات على البراعم الغضّة في SQ-03.',
    symptoms: ['البسيلا والحشرات القشرية والندوة العسلية'],
    severityEstimate: PriorityLevel.HIGH,
    capturedAt: daysAgo(2, 11),
  });

  const obsWilting = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ01.id,
    treeId: getTree('TREE-007').id,
    inspectorId: supervisorNorth.id,
    observationText: 'ذبول وجفاف أطراف الأغصان — ذبول جزئي مؤقت بسبب انسداد أحد نقاطات الري بالتنقيط وتم فحص الخط.',
    symptoms: ['ذبول وجفاف أطراف الأغصان'],
    severityEstimate: PriorityLevel.MEDIUM,
    capturedAt: daysAgo(4, 14),
  });

  const obsWiltingAfter = await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ01.id,
    treeId: getTree('TREE-007').id,
    inspectorId: supervisorNorth.id,
    observationText: 'حالة سليمة ونمو خضري سليم — إعادة معاينة TREE-007 بعد تنظيف نقاطات الري: عادت النضارة بالكامل.',
    symptoms: ['حالة سليمة ونمو خضري سليم'],
    severityEstimate: PriorityLevel.LOW,
    capturedAt: daysAgo(1, 9),
  });

  await ensureInspection({
    farmId: northFarm.id,
    zoneId: zoneSQ07.id,
    treeId: getTree('TREE-028').id,
    inspectorId: supervisorNorth.id,
    observationText: 'ذبول وجفاف أطراف الأغصان — إجهاد مائي طفيف على الأطراف العلوية لشتلة الليمون في SQ-07.',
    symptoms: ['ذبول وجفاف أطراف الأغصان'],
    severityEstimate: PriorityLevel.MEDIUM,
    capturedAt: daysAgo(0, 8),
  });

  // Valley farm isolated observations
  const obsValleyYellow = await ensureInspection({
    farmId: valleyFarm.id,
    zoneId: zoneSQ11.id,
    treeId: getTree('TREE-204').id,
    inspectorId: supervisorValley.id,
    observationText: 'اصفرار الأوراق — بداية اصفرار في أوراق المربع الغربي SQ-11 بمزرعة الوادي.',
    symptoms: ['اصفرار الأوراق'],
    severityEstimate: PriorityLevel.HIGH,
    capturedAt: daysAgo(2, 9),
  });

  await ensureInspection({
    farmId: valleyFarm.id,
    zoneId: zoneSQ10.id,
    treeId: getTree('TREE-201').id,
    inspectorId: supervisorValley.id,
    observationText: 'حالة سليمة ونمو خضري سليم — فحص دوري لمزرعة الوادي والمحصول بحالة ممتازة.',
    symptoms: ['حالة سليمة ونمو خضري سليم'],
    severityEstimate: PriorityLevel.LOW,
    capturedAt: daysAgo(1, 10),
  });

  // =========================================================================
  // 7. Agricultural Cases, Recommendations, Tasks, Follow-Ups, Operations, Alerts & Reports
  // =========================================================================

  // CASE-082 (Baseline existing case on TREE-024 / SQ-07)
  const existingCase082 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-082' },
  });
  if (!existingCase082) {
    const baselineInspection = await ensureInspection({
      farmId: northFarm.id,
      zoneId: zoneSQ07.id,
      treeId: getTree('TREE-024').id,
      inspectorId: supervisorNorth.id,
      observationText: 'ملاحظة أولية: رصد بقع بنية وتقرحات خفيفة على الأوراق السفلية للشجرة مع التفاف طفيف.',
      symptoms: ['تبقّع الأوراق وتقرح الحمضيات', 'التفاف الأوراق وصانعة الأنفاق'],
      severityEstimate: PriorityLevel.HIGH,
      capturedAt: daysAgo(5, 11),
    });

    const c082 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-082',
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: getTree('TREE-024').id,
        inspectionId: baselineInspection.id,
        createdById: supervisorNorth.id,
        title: 'متابعة أعراض تبقّع والتفاف الأوراق — TREE-024',
        description: 'فُتحت الحالة بناءً على الملاحظة الميدانية لمتابعة التطور وإعادة المعاينة خلال 7 أيام.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.WARNING,
        priority: PriorityLevel.HIGH,
        followUpStatus: CaseFollowUpStatus.ASSIGNED,
        openedAt: daysAgo(5, 11),
      },
    });

    await prisma.recommendation.create({
      data: {
        farmId: northFarm.id,
        caseId: c082.id,
        createdById: supervisorNorth.id,
        actionText: 'فحص انتظام الري وتقليم الأوراق المصابة بشدة وعرض العينة على مختص زراعي قبل أي تدخل كيميائي.',
        reason: 'تشابه أعراض التبقع مع الإجهاد المائي أو الإصابات الفطرية يستدعي معاينة موثقة قبل وصف أي مبيد.',
        scientificSource: 'دليل إرشاد الحمضيات UF/IFAS ومنهجية FAO 56 للري',
        applicationConditions: 'تنفّذ في الصباح الباكر مع تعقيم أدوات التقليم وتوثيق النتيجة بعد 7 أيام.',
        priority: PriorityLevel.HIGH,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-014' },
      update: {},
      create: {
        taskCode: 'TASK-014',
        farmId: northFarm.id,
        caseId: c082.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'إعادة معاينة الشجرة TREE-024 وتوثيق حالة الأوراق',
        instructions: 'فحص الأوراق الحديثة ومقارنة شدة البقع بعد ضبط الري وتقليم الفروع المتضررة.',
        dueDate: daysFromNow(3),
        status: TaskStatus.PENDING,
      },
    });

    await prisma.farmOperation.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: getTree('TREE-024').id,
        caseId: c082.id,
        executorId: supervisorNorth.id,
        operationType: OperationType.PRUNING,
        quantity: 1,
        unit: 'شجرة',
        notes: 'تقليم خفيف للأغصان السفلية المصابة وتحسين التهوية.',
        executedAt: daysAgo(4, 7),
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: c082.id,
        title: 'حالة زراعية عالية الأولوية — TREE-024',
        reason: 'تحتاج الشجرة TREE-024 في المربع SQ-07 إلى متابعة ميدانية ومراجعة المالك.',
        priority: PriorityLevel.HIGH,
        status: AlertStatus.UNREAD,
        createdAt: daysAgo(5, 12),
      },
    });
  }

  // CASE-083 (CRITICAL Citrus Canker in SQ-07 — mirrors Web 1920-6!)
  const existingCase083 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-083' },
  });
  if (!existingCase083) {
    const c083 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-083',
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: getTree('TREE-026').id,
        inspectionId: obsCanker.id,
        createdById: supervisorNorth.id,
        title: 'خطر التبقّع وتقرح الحمضيات النشط — TREE-026 (SQ-07)',
        description: 'رُصدت بقع بنية فلينية محاطة بهالة صفراء في القسم الجنوبي الغربي مع ارتفاع الرطوبة النسبية، وتتطلب عزلًا وتدخلًا وقائيًا موثقًا.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.CRITICAL,
        priority: PriorityLevel.CRITICAL,
        followUpStatus: CaseFollowUpStatus.IN_PROGRESS,
        openedAt: daysAgo(3, 9),
      },
    });

    await prisma.recommendation.createMany({
      data: [
        {
          farmId: northFarm.id,
          caseId: c083.id,
          createdById: supervisorNorth.id,
          actionText: 'الخطوة 1: إزالة الأوراق المصابة وتعقيم مقصات التقليم وتجنب الري بالرش لمنع انتشار البكتيريا.',
          reason: 'التقرّح البكتيري ينتقل بسرعة عبر الرطوبة والأدوات غير المعقمة بين الأشجار المتجاورة.',
          scientificSource: 'دليل إرشاد الحمضيات UF/IFAS — إدارة تقرّح الحمضيات',
          applicationConditions: 'تُنفّذ في طقس جاف مع حرق أو إبعاد المخلفات المصابة خارج البستان.',
          priority: PriorityLevel.CRITICAL,
          reviewStatus: ReviewStatus.APPROVED,
        },
        {
          farmId: northFarm.id,
          caseId: c083.id,
          createdById: supervisorNorth.id,
          actionText: 'الخطوة 2: استشارة مهندس وقاية نبات لاعتماد رش وقائي نحاسي مناسب حسب مرحلة الإثمار وإعادة الفحص بعد 7 أيام.',
          reason: 'حماية النموات الحديثة في المربع SQ-07 والحد من توسّع البؤرة للأشجار المجاورة.',
          scientificSource: 'بروتوكول المكافحة المتكاملة للحمضيات IPM / FAO',
          applicationConditions: 'لا يُطبّق أي مبيد إلا بعد موافقة المختص الزراعي واعتماد المالك.',
          priority: PriorityLevel.HIGH,
          reviewStatus: ReviewStatus.PENDING,
        },
      ],
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-015' },
      update: {},
      create: {
        taskCode: 'TASK-015',
        farmId: northFarm.id,
        caseId: c083.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'مسح الأشجار المجاورة في SQ-07 ومتابعة استجابة TREE-026',
        instructions: 'فحص الصف 04 بالكامل وتوثيق أي بقع جديدة على الأوراق أو الثمار.',
        dueDate: daysFromNow(2),
        status: TaskStatus.IN_PROGRESS,
      },
    });

    await prisma.followUpReview.create({
      data: {
        farmId: northFarm.id,
        caseId: c083.id,
        reviewerId: supervisorNorth.id,
        beforeInspectionId: obsCanker.id,
        comparisonNotes: 'مراجعة أولية بعد التقليم الصحي: توقّف ظهور بقع جديدة على البراعم العلوية، وتستمر المراقبة 5 أيام إضافية.',
        outcome: FollowUpOutcome.UNCHANGED,
        reviewedAt: daysAgo(1, 15),
      },
    });

    await prisma.farmOperation.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: getTree('TREE-026').id,
        caseId: c083.id,
        executorId: supervisorNorth.id,
        operationType: OperationType.TREATMENT,
        quantity: 2.5,
        unit: 'لتر محلول وقائي',
        notes: 'تطبيق إجراء وقائي موضعي وتعقيم الأدوات وفق التوصية المعتمدة.',
        executedAt: daysAgo(2, 7),
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: c083.id,
        title: 'تنبيه حرج: نشاط تبقّع حمضي في القطاع SQ-07',
        reason: 'تم رصد بقع فلينية نشطة على TREE-026 وتتطلب اعتماد التوصية الوقائية ومتابعة فورية.',
        priority: PriorityLevel.CRITICAL,
        status: AlertStatus.UNREAD,
        createdAt: daysAgo(3, 9),
      },
    });
  }

  // CASE-084 (OPEN Yellowing / Chlorosis in SQ-07)
  const existingCase084 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-084' },
  });
  if (!existingCase084) {
    const c084 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-084',
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: getTree('TREE-027').id,
        inspectionId: obsYellowing.id,
        createdById: supervisorNorth.id,
        title: 'اصفرار الأوراق بين العروق واشتباه نقص الحديد — TREE-027',
        description: 'ملاحظة اصفرار واضح بين العروق على الأوراق الحديثة؛ يُوصى بفحص ملوحة التربة ورطوبة الجذور.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.WARNING,
        priority: PriorityLevel.HIGH,
        followUpStatus: CaseFollowUpStatus.OPEN,
        openedAt: daysAgo(4, 10),
      },
    });

    await prisma.recommendation.create({
      data: {
        farmId: northFarm.id,
        caseId: c084.id,
        createdById: supervisorNorth.id,
        actionText: 'قياس درجة حموضة التربة (pH) وتصريف خط التنقيط ثم إضافة شيلات الحديد المخلبية بعد مراجعة المختص.',
        reason: 'الاصفرار المتماثل بين العروق يرتبط عادةً بارتفاع قلوية التربة أو اختلال امتصاص الحديد.',
        scientificSource: 'دليل تغذية الحمضيات — منظمة الأغذية والزراعة FAO',
        applicationConditions: 'يُطبّق مع الري الصباحي وتُعاد المعاينة بعد 10 أيام.',
        priority: PriorityLevel.HIGH,
        reviewStatus: ReviewStatus.PENDING,
      },
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-016' },
      update: {},
      create: {
        taskCode: 'TASK-016',
        farmId: northFarm.id,
        caseId: c084.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'فحص رطوبة التربة ونقاطات الري حول الشجرة TREE-027',
        instructions: 'التحقق من عدم وجود تجمع مياه زائد حول الجذور وأخذ عينة تربة بسيطة.',
        dueDate: daysFromNow(4),
        status: TaskStatus.PENDING,
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: c084.id,
        title: 'اصفرار أوراق متصاعد في القطاع SQ-07 — TREE-027',
        reason: 'حالة مفتوحة بانتظار فحص الجذور واعتماد توصية التغذية.',
        priority: PriorityLevel.HIGH,
        status: AlertStatus.UNREAD,
        createdAt: daysAgo(4, 11),
      },
    });
  }

  // CASE-085 (AWAITING_REINSPECT Psyllid in SQ-03)
  const existingCase085 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-085' },
  });
  if (!existingCase085) {
    const c085 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-085',
        farmId: northFarm.id,
        zoneId: zoneSQ03.id,
        treeId: getTree('TREE-116').id,
        inspectionId: obsPsyllid.id,
        createdById: supervisorNorth.id,
        title: 'متابعة بوادر البسيلا والندوة العسلية — TREE-116 (SQ-03)',
        description: 'رصد أولي لحوريات وبوادر ندوة عسلية في القطاع الأوسط؛ تم تنفيذ الغسل والتقليم بانتظار إعادة المعاينة.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.WARNING,
        priority: PriorityLevel.HIGH,
        followUpStatus: CaseFollowUpStatus.AWAITING_REINSPECT,
        openedAt: daysAgo(2, 11),
      },
    });

    await prisma.recommendation.create({
      data: {
        farmId: northFarm.id,
        caseId: c085.id,
        createdById: supervisorNorth.id,
        actionText: 'متابعة المصائد الصفراء اللاصقة وتنظيف النموات الغضّة وإعادة الفحص خلال 4 أيام للتأكد من خلو البراعم.',
        reason: 'السيطرة المبكرة على بسيلا الحمضيات تمنع انتشار الآفات الماصّة ونقل الأمراض الوعائية.',
        scientificSource: 'دليل المكافحة المتكاملة لبسيلا الحمضيات UF/IFAS',
        applicationConditions: 'تُراقب الأشجار المجاورة في الصفين 08 و09 يوميًا.',
        priority: PriorityLevel.HIGH,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-017' },
      update: {},
      create: {
        taskCode: 'TASK-017',
        farmId: northFarm.id,
        caseId: c085.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'تثبيت مصائد مراقبة وفحص البراعم في القطاع SQ-03',
        instructions: 'توثيق عدد الحشرات المرصودة وتقييم نظافة الأوراق الحديثة.',
        dueDate: daysAgo(1),
        status: TaskStatus.DONE,
        completedAt: daysAgo(1, 12),
        completionNotes: 'تم تثبيت 4 مصائد مراقبة وتنظيف النموات المتأثرة وانخفض النشاط الحشري بوضوح.',
      },
    });

    await prisma.followUpReview.create({
      data: {
        farmId: northFarm.id,
        caseId: c085.id,
        reviewerId: supervisorNorth.id,
        beforeInspectionId: obsPsyllid.id,
        comparisonNotes: 'تحسّن واضح وانخفاض في الإفرازات العسلية بعد الإجراء الميداني؛ جاهزة لإعادة المعاينة النهائية.',
        outcome: FollowUpOutcome.IMPROVED,
        reviewedAt: daysAgo(0, 10),
      },
    });

    await prisma.farmOperation.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ03.id,
        treeId: getTree('TREE-116').id,
        caseId: c085.id,
        executorId: supervisorNorth.id,
        operationType: OperationType.FERTILIZATION,
        quantity: 12,
        unit: 'كجم سماد متوازن',
        notes: 'تسميد متوازن مدروس للقطاع الأوسط دون إفراط نيتروجيني.',
        executedAt: daysAgo(1, 8),
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: c085.id,
        title: 'القطاع الأوسط SQ-03 بانتظار إعادة المعاينة النهائية',
        reason: 'تم إنجاز مهمة المتابعة TASK-017 لحالة TREE-116 وبانتظار التأكيد النهائي للإغلاق.',
        priority: PriorityLevel.MEDIUM,
        status: AlertStatus.UNREAD,
        createdAt: daysAgo(1, 13),
      },
    });
  }

  // CASE-086 (CLOSED case in SQ-01 — proves preserved follow-up history after closing!)
  const existingCase086 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-086' },
  });
  if (!existingCase086) {
    const c086 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-086',
        farmId: northFarm.id,
        zoneId: zoneSQ01.id,
        treeId: getTree('TREE-007').id,
        inspectionId: obsWilting.id,
        createdById: supervisorNorth.id,
        title: 'معالجة ذبول مؤقت وإصلاح خط التنقيط — TREE-007 (SQ-01)',
        description: 'رُصد ذبول طفيف بسبب انسداد أحد نقاطات الري؛ جرت الصيانة وأُغلقت الحالة بعد التأكد من استعادة النضارة.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.HEALTHY,
        priority: PriorityLevel.MEDIUM,
        followUpStatus: CaseFollowUpStatus.CLOSED,
        openedAt: daysAgo(4, 14),
        closedAt: daysAgo(1, 10),
        closeReason: 'تم تنظيف واستبدال النقاطات وإعادة معاينة الشجرة واستقرت حالتها الصحية بالكامل.',
      },
    });

    await prisma.recommendation.create({
      data: {
        farmId: northFarm.id,
        caseId: c086.id,
        createdById: supervisorNorth.id,
        actionText: 'فحص وتنظيف خط التنقيط وضبط مدة الري الصباحي في الصف 02 بالقطاع SQ-01.',
        reason: 'انسداد النقاط تسبب في نقص الرطوبة الموضعي حول الجذور.',
        scientificSource: 'منهجية FAO 56 لإدارة الري بالتنقيط في بساتين الحمضيات',
        applicationConditions: 'التأكد من تساوي تصريف المياه على كامل طول الخط.',
        priority: PriorityLevel.MEDIUM,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-018' },
      update: {},
      create: {
        taskCode: 'TASK-018',
        farmId: northFarm.id,
        caseId: c086.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'صيانة وتنظيف نقاطات الري في الصف 02 — SQ-01',
        instructions: 'فك النقاط المسدود واختبار ضغط الخط ثم متابعة رطوبة التربة.',
        dueDate: daysAgo(2),
        status: TaskStatus.DONE,
        completedAt: daysAgo(3, 9),
        completionNotes: 'تم استبدال نقطتين وتعديل تدفق المياه بنجاح.',
      },
    });

    await prisma.followUpReview.create({
      data: {
        farmId: northFarm.id,
        caseId: c086.id,
        reviewerId: supervisorNorth.id,
        beforeInspectionId: obsWilting.id,
        afterInspectionId: obsWiltingAfter.id,
        comparisonNotes: 'مقارنة قبل/بعد: اختفى الذبول تمامًا واستعادت الأوراق امتلاءها ولونها الأخضر الطبيعي.',
        outcome: FollowUpOutcome.IMPROVED,
        reviewedAt: daysAgo(1, 9),
      },
    });

    await prisma.farmOperation.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ01.id,
        treeId: getTree('TREE-007').id,
        caseId: c086.id,
        executorId: supervisorNorth.id,
        operationType: OperationType.IRRIGATION,
        quantity: 450,
        unit: 'لتر',
        notes: 'ري تعويضي منتظم بعد إصلاح خط التنقيط في القطاع الشمالي الشرقي.',
        executedAt: daysAgo(3, 10),
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: c086.id,
        title: 'إغلاق حالة ذبول في القطاع SQ-01 بعد التحسّن الكامل',
        reason: 'أُغلقت الحالة CASE-086 مع حفظ سجل المتابعة للمراجعة.',
        priority: PriorityLevel.LOW,
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedById: ownerNorth.id,
        acknowledgedAt: daysAgo(1, 11),
        createdAt: daysAgo(1, 10),
      },
    });
  }

  // Valley Farm isolated default case (CASE-201)
  const existingCase201 = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-201' },
  });
  if (!existingCase201) {
    const c201 = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-201',
        farmId: valleyFarm.id,
        zoneId: zoneSQ11.id,
        treeId: getTree('TREE-204').id,
        inspectionId: obsValleyYellow.id,
        createdById: supervisorValley.id,
        title: 'متابعة اصفرار الأوراق — TREE-204 (مزرعة الوادي)',
        description: 'حالة مستقلة خاصة بمزرعة الوادي للتحقق من عزل المزارع في لوحة التحكم.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.WARNING,
        priority: PriorityLevel.HIGH,
        followUpStatus: CaseFollowUpStatus.ASSIGNED,
        openedAt: daysAgo(2, 10),
      },
    });

    await prisma.fieldTask.upsert({
      where: { taskCode: 'TASK-201' },
      update: {},
      create: {
        taskCode: 'TASK-201',
        farmId: valleyFarm.id,
        caseId: c201.id,
        assigneeId: supervisorValley.id,
        assignedById: supervisorValley.id,
        title: 'فحص شبكة الري والتغذية للشجرة TREE-204 في SQ-11',
        instructions: 'فحص ضغط الري ومقارنة حالة الأوراق بعد 5 أيام.',
        dueDate: daysFromNow(3),
        status: TaskStatus.PENDING,
      },
    });

    await prisma.alert.create({
      data: {
        farmId: valleyFarm.id,
        caseId: c201.id,
        title: 'متابعة اصفرار أوراق في مزرعة الوادي — SQ-11',
        reason: 'تنبيه خاص بمالك ومشرفة مزرعة الوادي فقط.',
        priority: PriorityLevel.HIGH,
        status: AlertStatus.UNREAD,
        createdAt: daysAgo(2, 10),
      },
    });
  }

  // =========================================================================
  // 8. Baseline Executive Reports (Idempotent by unique reportCode)
  // =========================================================================
  await prisma.report.upsert({
    where: { reportCode: 'RPT-3048' },
    update: {},
    create: {
      reportCode: 'RPT-3048',
      version: 1,
      farmId: northFarm.id,
      createdById: supervisorNorth.id,
      title: 'تقرير متابعة المربع الجنوبي الغربي SQ-07',
      periodStart: daysAgo(7),
      periodEnd: daysAgo(0),
      snapshotJson: {
        farmName: northFarm.name,
        totalZones: 3,
        totalTrees: 21,
        inspectedTrees: 8,
        openCases: 4,
        closedCases: 1,
        pendingTasks: 3,
        note: 'نسخة مرجعية مولّدة من بيانات قاعدة البيانات للمتابعة الأسبوعية.',
      },
    },
  });

  await prisma.report.upsert({
    where: { reportCode: 'RPT-3049' },
    update: {},
    create: {
      reportCode: 'RPT-3049',
      version: 1,
      farmId: northFarm.id,
      createdById: ownerNorth.id,
      title: 'الملخص التنفيذي لصحة القطاعات (SQ-01 · SQ-03 · SQ-07)',
      periodStart: daysAgo(14),
      periodEnd: daysAgo(0),
      snapshotJson: {
        farmName: northFarm.name,
        totalZones: 3,
        totalTrees: 21,
        overallHealthPercent: 86,
        openCases: 4,
        closedCases: 1,
        note: 'لقطة تنفيذية دورية لحالة صحة الأشجار والعمليات الزراعية المنجزة.',
      },
    },
  });

  await prisma.report.upsert({
    where: { reportCode: 'RPT-4001' },
    update: {},
    create: {
      reportCode: 'RPT-4001',
      version: 1,
      farmId: valleyFarm.id,
      createdById: ownerValley.id,
      title: 'تقرير صحة مزرعة الوادي لليمون (SQ-10 · SQ-11)',
      periodStart: daysAgo(7),
      periodEnd: daysAgo(0),
      snapshotJson: {
        farmName: valleyFarm.name,
        totalZones: 2,
        totalTrees: 6,
        openCases: 1,
        closedCases: 0,
        note: 'تقرير مستقل خاص بمزرعة الوادي لليمون.',
      },
    },
  });

  // =========================================================================
  // 9. Field Sensor Nodes, Soil Telemetry & Weather Records (M08)
  // =========================================================================
  const devSQ01 = await prisma.sensorDevice.upsert({
    where: { deviceCode: 'SNS-SQ01-01' },
    update: { lastSeenAt: new Date() },
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ01.id,
      deviceCode: 'SNS-SQ01-01',
      name: 'عقدة تربة القطاع الشمالي SQ-01',
      deviceType: SensorDeviceType.SOIL_MULTI,
      modelName: 'DFRobot SEN0604/SEN0605 + ESP32',
      protocol: 'RS485/Modbus-ESP32',
      depthCm: 25,
      batteryPct: 96,
      status: SensorDeviceStatus.ONLINE,
      calibrationDate: daysAgo(20),
      lastSeenAt: new Date(),
    },
  });

  const devSQ03 = await prisma.sensorDevice.upsert({
    where: { deviceCode: 'SNS-SQ03-01' },
    update: { lastSeenAt: new Date() },
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ03.id,
      deviceCode: 'SNS-SQ03-01',
      name: 'عقدة تربة القطاع الأوسط SQ-03',
      deviceType: SensorDeviceType.SOIL_MULTI,
      modelName: 'DFRobot SEN0604/SEN0605 + ESP32',
      protocol: 'RS485/Modbus-ESP32',
      depthCm: 25,
      batteryPct: 89,
      status: SensorDeviceStatus.ONLINE,
      calibrationDate: daysAgo(18),
      lastSeenAt: new Date(),
    },
  });

  const devSQ07 = await prisma.sensorDevice.upsert({
    where: { deviceCode: 'SNS-SQ07-01' },
    update: { lastSeenAt: new Date() },
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ07.id,
      deviceCode: 'SNS-SQ07-01',
      name: 'عقدة تربة القطاع الجنوبي الغربي SQ-07',
      deviceType: SensorDeviceType.SOIL_MULTI,
      modelName: 'DFRobot SEN0604/SEN0605 + ESP32',
      protocol: 'RS485/Modbus-ESP32',
      depthCm: 30,
      batteryPct: 84,
      status: SensorDeviceStatus.ONLINE,
      calibrationDate: daysAgo(15),
      lastSeenAt: new Date(),
    },
  });

  const devValley = await prisma.sensorDevice.upsert({
    where: { deviceCode: 'SNS-SQ10-01' },
    update: { lastSeenAt: new Date() },
    create: {
      farmId: valleyFarm.id,
      zoneId: zoneSQ10.id,
      deviceCode: 'SNS-SQ10-01',
      name: 'عقدة تربة مزرعة الوادي SQ-10',
      deviceType: SensorDeviceType.SOIL_MULTI,
      modelName: 'DFRobot SEN0604 + ESP32',
      protocol: 'RS485/Modbus-ESP32',
      depthCm: 25,
      batteryPct: 91,
      status: SensorDeviceStatus.ONLINE,
      calibrationDate: daysAgo(12),
      lastSeenAt: new Date(),
    },
  });

  const existingReadingsCount = await prisma.sensorReading.count({
    where: { farmId: northFarm.id },
  });
  if (existingReadingsCount === 0) {
    await prisma.sensorReading.createMany({
      data: [
        // SQ-01 readings (optimal moisture ~58%)
        { farmId: northFarm.id, zoneId: zoneSQ01.id, deviceId: devSQ01.id, soilMoisturePct: 56.4, soilTempC: 23.8, soilPh: 6.5, soilEcUsCm: 1120, nitrogenPpm: 48, phosphorusPpm: 24, potassiumPpm: 165, airTempC: 26.2, airHumidityPct: 58, qualityFlag: ReadingQualityFlag.VALID, notes: 'قراءة صباحية مستقرة ضمن النطاق المثالي للحمضيات.', measuredAt: daysAgo(2, 7) },
        { farmId: northFarm.id, zoneId: zoneSQ01.id, deviceId: devSQ01.id, soilMoisturePct: 59.2, soilTempC: 24.1, soilPh: 6.4, soilEcUsCm: 1145, nitrogenPpm: 49, phosphorusPpm: 25, potassiumPpm: 168, airTempC: 25.5, airHumidityPct: 60, qualityFlag: ReadingQualityFlag.VALID, notes: 'استجابة ممتازة بعد دورة الري بالتنقيط.', measuredAt: daysAgo(1, 8) },
        { farmId: northFarm.id, zoneId: zoneSQ01.id, deviceId: devSQ01.id, soilMoisturePct: 57.8, soilTempC: 24.0, soilPh: 6.5, soilEcUsCm: 1130, nitrogenPpm: 47, phosphorusPpm: 24, potassiumPpm: 164, airTempC: 25.0, airHumidityPct: 59, qualityFlag: ReadingQualityFlag.VALID, notes: 'الرطوبة والملوحة ضمن النطاق المثالي.', measuredAt: daysAgo(0, 7) },

        // SQ-03 readings (good moisture ~61%)
        { farmId: northFarm.id, zoneId: zoneSQ03.id, deviceId: devSQ03.id, soilMoisturePct: 63.0, soilTempC: 24.4, soilPh: 6.6, soilEcUsCm: 1210, nitrogenPpm: 52, phosphorusPpm: 26, potassiumPpm: 170, airTempC: 26.8, airHumidityPct: 62, qualityFlag: ReadingQualityFlag.VALID, notes: 'توازن جيد في رطوبة القطاع الأوسط.', measuredAt: daysAgo(2, 8) },
        { farmId: northFarm.id, zoneId: zoneSQ03.id, deviceId: devSQ03.id, soilMoisturePct: 61.5, soilTempC: 24.2, soilPh: 6.5, soilEcUsCm: 1195, nitrogenPpm: 50, phosphorusPpm: 25, potassiumPpm: 169, airTempC: 25.9, airHumidityPct: 61, qualityFlag: ReadingQualityFlag.VALID, notes: 'قراءة حديثة مستقرة.', measuredAt: daysAgo(0, 8) },

        // SQ-07 readings (lower moisture ~37% + higher humidity -> triggers irrigation guidance!)
        { farmId: northFarm.id, zoneId: zoneSQ07.id, deviceId: devSQ07.id, soilMoisturePct: 48.0, soilTempC: 25.8, soilPh: 6.8, soilEcUsCm: 1380, nitrogenPpm: 38, phosphorusPpm: 19, potassiumPpm: 142, airTempC: 27.5, airHumidityPct: 66, qualityFlag: ReadingQualityFlag.VALID, notes: 'انخفاض تدريجي في رطوبة التربة مع ارتفاع الرطوبة النسبية.', measuredAt: daysAgo(2, 9) },
        { farmId: northFarm.id, zoneId: zoneSQ07.id, deviceId: devSQ07.id, soilMoisturePct: 41.2, soilTempC: 26.3, soilPh: 6.9, soilEcUsCm: 1420, nitrogenPpm: 36, phosphorusPpm: 18, potassiumPpm: 138, airTempC: 27.9, airHumidityPct: 64, qualityFlag: ReadingQualityFlag.VALID, notes: 'تحتاج متابعة انتظام نقاطات الري في الصف 04.', measuredAt: daysAgo(1, 9) },
        { farmId: northFarm.id, zoneId: zoneSQ07.id, deviceId: devSQ07.id, soilMoisturePct: 37.5, soilTempC: 26.5, soilPh: 6.9, soilEcUsCm: 1440, nitrogenPpm: 35, phosphorusPpm: 18, potassiumPpm: 135, airTempC: 26.4, airHumidityPct: 63, qualityFlag: ReadingQualityFlag.VALID, notes: 'رطوبة منخفضة نسبيًا في منطقة الجذور؛ يُنصح بمراجعة جدول الري الصباحي.', measuredAt: daysAgo(0, 8) },

        // Valley farm isolated sensor reading
        { farmId: valleyFarm.id, zoneId: zoneSQ10.id, deviceId: devValley.id, soilMoisturePct: 54.0, soilTempC: 25.2, soilPh: 6.7, soilEcUsCm: 1180, nitrogenPpm: 45, phosphorusPpm: 22, potassiumPpm: 158, airTempC: 27.0, airHumidityPct: 56, qualityFlag: ReadingQualityFlag.VALID, notes: 'قراءة مزرعة الوادي المعزولة.', measuredAt: daysAgo(0, 8) },
      ],
    });
  }

  const existingWeatherCount = await prisma.weatherRecord.count({
    where: { farmId: northFarm.id },
  });
  if (existingWeatherCount === 0) {
    await prisma.weatherRecord.createMany({
      data: [
        {
          farmId: northFarm.id,
          recordType: WeatherRecordType.OBSERVATION,
          source: 'محطة طقس المزرعة الشمالية',
          tempC: 26.0,
          humidityPct: 61.0,
          windSpeedKmh: 11.5,
          rainProbPct: 10,
          rainMm: 0,
          conditionText: 'غائم جزئيًا — مناسب للطيران والري',
          observedAt: daysAgo(0, 8),
          validUntil: daysFromNow(1),
        },
        {
          farmId: northFarm.id,
          recordType: WeatherRecordType.FORECAST,
          source: 'نشرة الأرصاد الزراعية (توقّع 24 ساعة)',
          tempC: 27.5,
          humidityPct: 58.0,
          windSpeedKmh: 13.0,
          rainProbPct: 15,
          rainMm: 0,
          conditionText: 'مشمس معتدل',
          observedAt: daysFromNow(1),
          validUntil: daysFromNow(2),
        },
        {
          farmId: northFarm.id,
          recordType: WeatherRecordType.FORECAST,
          source: 'نشرة الأرصاد الزراعية (توقّع 48 ساعة)',
          tempC: 25.0,
          humidityPct: 68.0,
          windSpeedKmh: 16.0,
          rainProbPct: 45,
          rainMm: 4.5,
          conditionText: 'زخات مطر خفيفة محتملة',
          observedAt: daysFromNow(2),
          validUntil: daysFromNow(3),
        },
        {
          farmId: valleyFarm.id,
          recordType: WeatherRecordType.OBSERVATION,
          source: 'محطة طقس مزرعة الوادي',
          tempC: 28.0,
          humidityPct: 55.0,
          windSpeedKmh: 10.0,
          rainProbPct: 5,
          rainMm: 0,
          conditionText: 'صحو ومعتدل',
          observedAt: daysAgo(0, 8),
          validUntil: daysFromNow(1),
        },
      ],
    });
  }

  // =========================================================================
  // 10. Drone Aerial Survey Missions & Field Inspection Images (M05, M06)
  // =========================================================================
  await prisma.droneMission.upsert({
    where: { missionCode: 'MSN-001' },
    update: {},
    create: {
      missionCode: 'MSN-001',
      farmId: northFarm.id,
      zoneId: zoneSQ01.id,
      operatorId: supervisorNorth.id,
      droneModel: 'DJI Mavic 3 Multispectral',
      missionTitle: 'مسح جوي دوري لصحة الغطاء الخضري — SQ-01',
      objective: 'التحقق من انتظام النمو الخضري واكتشاف أي بؤر إجهاد مائي مبكرة.',
      altitudeMeters: 25,
      batteryStartPct: 96,
      gpsSatellites: 16,
      windOk: true,
      preflightChecked: true,
      status: DroneMissionStatus.COMPLETED,
      progressPercent: 100,
      capturedImagesCount: 18,
      scheduledAt: daysAgo(5, 7),
      startedAt: daysAgo(5, 7),
      completedAt: daysAgo(5, 8),
      notes: 'اكتمل المسح بنسبة تغطية 100% دون رصد أي إجهاد مائي في القطاع SQ-01.',
    },
  });

  const msn002 = await prisma.droneMission.upsert({
    where: { missionCode: 'MSN-002' },
    update: {},
    create: {
      missionCode: 'MSN-002',
      farmId: northFarm.id,
      zoneId: zoneSQ07.id,
      operatorId: supervisorNorth.id,
      droneModel: 'DJI Mavic 3 Multispectral',
      missionTitle: 'مسح جوي مركّز لبؤر التبقّع والاصفرار — SQ-07',
      objective: 'توثيق المساحة المتأثرة في الصفين 03 و04 وتوجيه الفحص الميداني.',
      altitudeMeters: 20,
      batteryStartPct: 92,
      gpsSatellites: 15,
      windOk: true,
      preflightChecked: true,
      status: DroneMissionStatus.COMPLETED,
      progressPercent: 100,
      capturedImagesCount: 24,
      scheduledAt: daysAgo(3, 7),
      startedAt: daysAgo(3, 7),
      completedAt: daysAgo(3, 8),
      notes: 'تم رصد بؤرة تبقّع واصفرار حول الأشجار TREE-024 وTREE-026 وTREE-027 وربطها بالحالات المفتوحة.',
    },
  });

  await prisma.droneMission.upsert({
    where: { missionCode: 'MSN-003' },
    update: {},
    create: {
      missionCode: 'MSN-003',
      farmId: northFarm.id,
      zoneId: zoneSQ03.id,
      operatorId: supervisorNorth.id,
      droneModel: 'DJI Mavic 3 Multispectral',
      missionTitle: 'مهمة مسح متابعة بعد مكافحة البسيلا — SQ-03',
      objective: 'التأكد من تحسّن النموات الغضّة ومراجعة تغطية القطاع الأوسط.',
      altitudeMeters: 22,
      batteryStartPct: 94,
      gpsSatellites: 15,
      windOk: true,
      preflightChecked: true,
      status: DroneMissionStatus.PREFLIGHT_OK,
      progressPercent: 0,
      capturedImagesCount: 0,
      scheduledAt: daysFromNow(1),
      notes: 'جاهزة للإقلاع الفوري من واجهة مهام الطيران بعد فحص الجاهزية.',
    },
  });

  await prisma.droneMission.upsert({
    where: { missionCode: 'MSN-201' },
    update: {},
    create: {
      missionCode: 'MSN-201',
      farmId: valleyFarm.id,
      zoneId: zoneSQ11.id,
      operatorId: supervisorValley.id,
      droneModel: 'DJI Air 3 Survey Kit',
      missionTitle: 'مسح استكشافي للمربع الغربي — مزرعة الوادي',
      objective: 'تقييم تغطية الأشجار في SQ-11.',
      altitudeMeters: 25,
      batteryStartPct: 90,
      gpsSatellites: 14,
      windOk: true,
      preflightChecked: false,
      status: DroneMissionStatus.PLANNED,
      progressPercent: 0,
      capturedImagesCount: 0,
      scheduledAt: daysFromNow(2),
    },
  });

  // Seed sample inspection images linked to real observations (idempotent check)
  const existingImagesCount = await prisma.inspectionImage.count({
    where: { farmId: northFarm.id },
  });
  if (existingImagesCount === 0) {
    await prisma.inspectionImage.createMany({
      data: [
        {
          farmId: northFarm.id,
          inspectionId: obsCanker.id,
          missionId: msn002.id,
          treeId: getTree('TREE-026').id,
          uploadedById: supervisorNorth.id,
          fileUrl: '/images/disease-canker.jpg',
          originalName: 'SQ07-TREE026-canker-close.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 757103,
          source: ImageSourceType.DRONE_IMPORT,
          qualityStatus: ImageQualityStatus.APPROVED,
          qualityNotes: 'صورة واضحة وعالية الدقة ومطابقة لنطاق الفحص الميداني.',
          capturedAt: daysAgo(3, 8),
        },
        {
          farmId: northFarm.id,
          inspectionId: obsYellowing.id,
          missionId: msn002.id,
          treeId: getTree('TREE-027').id,
          uploadedById: supervisorNorth.id,
          fileUrl: '/images/disease-yellowing.jpg',
          originalName: 'SQ07-TREE027-chlorosis.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 673462,
          source: ImageSourceType.PHONE,
          qualityStatus: ImageQualityStatus.APPROVED,
          qualityNotes: 'إضاءة ممتازة توضّح الاصفرار بين العروق.',
          capturedAt: daysAgo(4, 10),
        },
        {
          farmId: northFarm.id,
          inspectionId: obsPsyllid.id,
          treeId: getTree('TREE-116').id,
          uploadedById: supervisorNorth.id,
          fileUrl: '/images/disease-psyllid.jpg',
          originalName: 'SQ03-TREE116-psyllid.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 774504,
          source: ImageSourceType.UPLOAD,
          qualityStatus: ImageQualityStatus.APPROVED,
          qualityNotes: 'دليل بصري معتمد لحالة البسيلا في القطاع الأوسط.',
          capturedAt: daysAgo(2, 11),
        },
      ],
    });
  }

  // =========================================================================
  // 11. Approved Citrus Knowledge Base Articles & Welcome Chat (M10, M13)
  // =========================================================================
  const knowledgeArticles = [
    {
      code: 'KA-001',
      title: 'تشخيص ومراجعة اصفرار أوراق الليمون (الكلوروز والتمييز عن HLB)',
      topic: 'أمراض وأعراض الأوراق',
      summary: 'الفرق الميداني بين اصفرار نقص الحديد/النيتروجين المتماثل والاصفرار المبرقش غير المتماثل المشتبه بارتباطه باخضرار الحمضيات.',
      content: 'عند ملاحظة اصفرار الأوراق في الليمون: (1) افحص التماثل بين جانبي الورقة؛ فالاصفرار المتماثل مع بقاء العروق خضراء يشير غالبًا لنقص الحديد أو ارتفاع قلوية التربة (pH > 7.2). (2) افحص رطوبة منطقة الجذور وانتظام نقاطات التنقيط لاستبعاد تعفّن الجذور. (3) عند وجود تبرقش غير متماثل، افتح حالة عالية الأولوية واطلب معاينة مختص زراعي قبل أي تدخل كيميائي.',
      scientificSource: 'UF/IFAS Florida Citrus Production Guide (2025-2026) — Visual Diagnosis Limits',
      keywords: ['اصفرار', 'كلوروز', 'حديد', 'نيتروجين', 'HLB', 'الأوراق', 'pH'],
      imageUrl: '/images/disease-yellowing.jpg',
    },
    {
      code: 'KA-002',
      title: 'بروتوكول التعامل الوقائي مع تبقّع وتقرّح الحمضيات (Citrus Canker)',
      topic: 'الأمراض البكتيرية والفطرية',
      summary: 'إجراءات العزل والتعقيم والوقاية الميدانية عند رصد بقع بنية فلينية محاطة بهالة صفراء.',
      content: 'تتسبب بكتيريا Xanthomonas citri في بقع فلينية بارزة محاطة بهالة صفراء وتنشط مع ارتفاع الرطوبة وتناثر الماء. الإجراء الآمن: (1) تجنّب الري الرذاذي واستخدم التنقيط الأرضي فقط. (2) تعقيم مقصات التقليم بالكحول أو الكلور المخفف بين كل شجرة وأخرى. (3) توثيق الحالة ومراجعتها مع مهندس وقاية قبل اعتماد أي رش نحاسي وقائي مع إعادة الفحص بعد 7 أيام.',
      scientificSource: 'UF/IFAS Citrus Canker IPM Protocol & FAO Plant Health Guidelines',
      keywords: ['تبقع', 'تبقّع', 'تقرح', 'تقرّح', 'بقع', 'بكتيريا', 'نحاس', 'SQ-07'],
      imageUrl: '/images/disease-canker.jpg',
    },
    {
      code: 'KA-003',
      title: 'إدارة صانعة أنفاق أوراق الحمضيات والتفاف النموات الغضّة',
      topic: 'الآفات الحشرية',
      summary: 'التعرّف على الأنفاق الفضية المتعرجة وإدارة التسميد النيتروجيني للحد من الإصابة.',
      content: 'تهاجم يرقات Phyllocnistis citrella الأوراق الحديثة الغضّة مسببة أنفاقًا فضية والتفافًا. يُنصح بتجنب الإفراط في التسميد النيتروجيني الذي يدفع لنموات غضّة مستمرة، ومتابعة الأعداء الحيوية، وتحديد شدة الإصابة ميدانيًا على الأشجار الصغيرة أولًا قبل أي قرار مكافحة.',
      scientificSource: 'FAO Integrated Pest Management for Citrus Orchards',
      keywords: ['التفاف', 'صانعة', 'انفاق', 'أنفاق', 'يرقات', 'حشرة'],
      imageUrl: '/images/disease-leafminer.jpg',
    },
    {
      code: 'KA-004',
      title: 'رصد بسيلا الحمضيات الآسيوية والحشرات القشرية والندوة العسلية',
      topic: 'الآفات الماصّة للعصارة',
      summary: 'أهمية الكشف المبكر عن البسيلا والمصائد الصفراء اللاصقة لمنع انتقال الأمراض الوعائية.',
      content: 'البسيلا الآسيوية (Diaphorina citri) والحشرات القشرية تفرز ندوة عسلية قد يتبعها عفن هبابي. استخدم مصائد لاصقة صفراء لرصد الكثافة، وافحص البراعم الطرفية أسبوعيًا، وافتح حالة متابعة فورية مع مسح الأشجار المجاورة في نفس الصف.',
      scientificSource: 'UF/IFAS Asian Citrus Psyllid Monitoring Guide',
      keywords: ['بسيلا', 'قشرية', 'ندوة', 'عسلية', 'حشرات', 'مصائد'],
      imageUrl: '/images/disease-psyllid.jpg',
    },
    {
      code: 'KA-005',
      title: 'إرشاد الري بالتنقيط في بساتين الليمون وفق منهجية FAO 56',
      topic: 'الري والتربة والحساسات',
      summary: 'عتبات رطوبة التربة المثلى للحمضيات وكيفية تفسير قراءات الحساسات والطقس قبل تعديل الري.',
      content: 'يتراوح النطاق المرجعي الجيد لرطوبة التربة الحجمية في بساتين الليمون الطميية بين 45% و65% ودرجة الحموضة pH بين 6.0 و7.0 والتوصيل الكهربائي EC أقل من 1600 µS/cm. عند هبوط الرطوبة دون 42% مع عدم توقع أمطار > 5 ملم، يُوصى بزيادة مدة الري الصباحي وفحص ضغط نقاطات التنقيط. وعند تضارب القراءات أو قِدَمها (> 24 ساعة)، تُفتح مهمة تحقق ميداني قبل تعديل الجدول.',
      scientificSource: 'FAO Irrigation and Drainage Paper No. 56 (Allen et al.) — Chapter 8',
      keywords: ['ري', 'رطوبة', 'تربة', 'حساس', 'حساسات', 'ذبول', 'جفاف', 'تنقيط', 'FAO', 'مطر', 'طقس', 'EC'],
      imageUrl: '/images/disease-wilting.jpg',
    },
    {
      code: 'KA-006',
      title: 'بروتوكول المسح الجوي بالدرون وفحص الجاهزية قبل الإقلاع',
      topic: 'المسح الجوي بالدرون',
      summary: 'معايير السلامة الميدانية (البطارية، الأقمار GPS، سرعة الرياح) لرفع جودة الصور الجوية.',
      content: 'قبل بدء أي مهمة مسح جوي بالدرون يجب التحقق من: (1) شحن البطارية >= 40% (يفضّل > 80%). (2) استقرار إشارة GPS بـ 8 أقمار على الأقل. (3) سرعة رياح آمنة (< 25 كم/س) وإضاءة صباحية معتدلة لتقليل الظلال الحادة. تُستخدم الصور الجوية لتحديد بؤر الاشتباه وتوجيه الفحص القريب بالعين أو الهاتف.',
      scientificSource: 'AgroCommand Field Survey & DJI Agricultural Safety Guidelines',
      keywords: ['درون', 'طائرة', 'طيران', 'مسح', 'جوي', 'مهمة', 'جاهزية', 'بطارية', 'GPS'],
      imageUrl: '/images/orchard-plot.jpg',
    },
  ];

  for (const art of knowledgeArticles) {
    await prisma.knowledgeArticle.upsert({
      where: { code: art.code },
      update: {
        title: art.title,
        summary: art.summary,
        content: art.content,
        keywords: art.keywords,
        imageUrl: art.imageUrl,
      },
      create: {
        ...art,
        version: 1,
        approvalStatus: ArticleApprovalStatus.APPROVED,
        approvedById: reviewerNorth.id,
      },
    });
  }

  // Ensure initial email notifications exist once (Sec. 18.2 Bonus Outbox)
  const existingEmailCount = await prisma.emailNotification.count({
    where: { farmId: northFarm.id },
  });
  if (existingEmailCount === 0) {
    await prisma.emailNotification.createMany({
      data: [
        {
          farmId: northFarm.id,
          triggeredById: supervisorNorth.id,
          recipientEmail: ownerNorth.email,
          recipientName: ownerNorth.fullName,
          subject: 'فتح حالة زراعية جديدة: اصفرار الأوراق على الشجرة TREE-027 (SQ-07)',
          bodyText:
            'تم فتح حالة زراعية جديدة استنادًا إلى ملاحظة المشرف النصية «اصفرار الأوراق» في القطاع الجنوبي الغربي SQ-07 وإسناد مهمة متابعة ميدانية بموعد محدد.',
          eventType: 'CASE_OPENED',
          resourceType: 'AgriculturalCase',
          status: 'SIMULATED_OUTBOX',
          providerMessageId: 'outbox-seed-001',
          sentAt: daysAgo(1, 9),
        },
        {
          farmId: northFarm.id,
          triggeredById: supervisorNorth.id,
          recipientEmail: ownerNorth.email,
          recipientName: ownerNorth.fullName,
          subject: 'مشاركة التقرير الزراعي الشهري الموثّق لمزرعة الليمون الشمالية',
          bodyText:
            'تم إصدار ومشاركة النسخة الثابتة من التقرير الزراعي الشهري لمزرعة الليمون الشمالية. يمكنك تنزيله مباشرة بصيغة Excel (.xlsx) أو CSV أو طباعته بصيغة PDF عربي من لوحة التقارير.',
          eventType: 'REPORT_SHARED',
          resourceType: 'Report',
          status: 'SIMULATED_OUTBOX',
          providerMessageId: 'outbox-seed-002',
          sentAt: daysAgo(0, 8),
        },
      ],
    });
  }

  // Ensure initial audit log exists once
  const existingAudit = await prisma.auditLog.findFirst({
    where: { action: 'SEED_DEFAULT_DATA_V3' },
  });
  if (!existingAudit) {
    await prisma.auditLog.create({
      data: {
        farmId: northFarm.id,
        actorId: admin.id,
        action: 'SEED_DEFAULT_DATA_V3',
        resourceType: 'Farm',
        resourceId: northFarm.id,
        details: {
          message: 'تهيئة البيانات الكاملة: الحساسات والتربة والطقس ومهام الدرون وصور الفحص وقاعدة المعرفة والمراجع الزراعي',
          obsRefs: [obsHealthy1.id, obsLeafMiner.id, obsYellowing.id, obsCanker.id, obsPsyllid.id, obsWilting.id],
        },
      },
    });
  }

  console.log('Comprehensive AgroCommand default seed (v3 with Sensors, Drones, Images, Knowledge & Reviewer) completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
