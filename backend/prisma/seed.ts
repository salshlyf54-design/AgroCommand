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
  OperationType,
  AlertStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding AgroCommand database...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const ownerHash = await bcrypt.hash('Owner@123', 10);
  const supervisorHash = await bcrypt.hash('Super@123', 10);
  const disabledHash = await bcrypt.hash('Disabled@123', 10);

  // 1. Users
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

  // 2. Farms (2 separate farms to validate cross-farm isolation)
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
        notes: 'مزرعة الليمون المرجعية لمتابعة صحة الأشجار والحالات الميدانية.',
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

  // 3. Memberships
  const memberships = [
    { userId: ownerNorth.id, farmId: northFarm.id, role: FarmRole.OWNER },
    { userId: supervisorNorth.id, farmId: northFarm.id, role: FarmRole.SUPERVISOR },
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

  // 4. Agricultural Zones
  const zoneSQ07 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: northFarm.id, code: 'SQ-07' } },
    update: {},
    create: {
      farmId: northFarm.id,
      code: 'SQ-07',
      name: 'المربع الزراعي الشمالي SQ-07',
      areaSqm: 12500,
      soilType: 'طميية رملية جيدة التصريف',
    },
  });

  const zoneSQ03 = await prisma.agriculturalZone.upsert({
    where: { farmId_code: { farmId: northFarm.id, code: 'SQ-03' } },
    update: {},
    create: {
      farmId: northFarm.id,
      code: 'SQ-03',
      name: 'المربع الزراعي الشرقي SQ-03',
      areaSqm: 9800,
      soilType: 'طميية متوسطة',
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

  // 5. Lemon Trees
  const tree024 = await prisma.tree.upsert({
    where: { qrCode: 'AGRO-QR-TREE-024' },
    update: {},
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ07.id,
      treeCode: 'TREE-024',
      qrCode: 'AGRO-QR-TREE-024',
      rowLabel: 'الصف 03',
      positionInRow: 'الموضع 04',
      variety: 'ليمون بلدي',
      ageYears: 4.5,
      growthStage: 'إثمار نشط',
      healthStatus: HealthStatus.WARNING,
    },
  });

  await prisma.tree.upsert({
    where: { qrCode: 'AGRO-QR-TREE-025' },
    update: {},
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ07.id,
      treeCode: 'TREE-025',
      qrCode: 'AGRO-QR-TREE-025',
      rowLabel: 'الصف 03',
      positionInRow: 'الموضع 05',
      variety: 'ليمون بلدي',
      ageYears: 4.5,
      growthStage: 'إثمار نشط',
      healthStatus: HealthStatus.HEALTHY,
    },
  });

  await prisma.tree.upsert({
    where: { qrCode: 'AGRO-QR-TREE-111' },
    update: {},
    create: {
      farmId: northFarm.id,
      zoneId: zoneSQ03.id,
      treeCode: 'TREE-111',
      qrCode: 'AGRO-QR-TREE-111',
      rowLabel: 'الصف 08',
      positionInRow: 'الموضع 02',
      variety: 'ليمون بنزهير',
      ageYears: 3.0,
      growthStage: 'نمو خضري',
      healthStatus: HealthStatus.ATTENTION,
    },
  });

  await prisma.tree.upsert({
    where: { qrCode: 'AGRO-QR-TREE-201' },
    update: {},
    create: {
      farmId: valleyFarm.id,
      zoneId: zoneSQ10.id,
      treeCode: 'TREE-201',
      qrCode: 'AGRO-QR-TREE-201',
      rowLabel: 'الصف 01',
      positionInRow: 'الموضع 01',
      variety: 'ليمون بلدي',
      ageYears: 5.0,
      growthStage: 'إثمار نشط',
      healthStatus: HealthStatus.HEALTHY,
    },
  });

  // 6. Initial baseline inspection, case, recommendation, task, alert & report on North Farm
  const existingCase = await prisma.agriculturalCase.findUnique({
    where: { caseCode: 'CASE-082' },
  });

  if (!existingCase) {
    const baselineInspection = await prisma.inspection.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: tree024.id,
        inspectorId: supervisorNorth.id,
        method: InspectionMethod.MANUAL_OBSERVATION,
        observationText: 'ملاحظة أولية: رصد بقع بنية وتقرحات خفيفة على الأوراق السفلية للشجرة مع التفاف طفيف.',
        symptoms: ['تبقّع الأوراق', 'التفاف الأوراق'],
        severityEstimate: PriorityLevel.HIGH,
      },
    });

    const baselineCase = await prisma.agriculturalCase.create({
      data: {
        caseCode: 'CASE-082',
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: tree024.id,
        inspectionId: baselineInspection.id,
        createdById: supervisorNorth.id,
        title: 'متابعة أعراض تبقّع والتفاف الأوراق — TREE-024',
        description: 'فُتحت الحالة بناءً على الملاحظة الميدانية لمتابعة التطور وإعادة المعاينة خلال 7 أيام.',
        sourceType: CaseSourceType.OBSERVATION,
        healthStatus: HealthStatus.WARNING,
        priority: PriorityLevel.HIGH,
        followUpStatus: CaseFollowUpStatus.ASSIGNED,
      },
    });

    await prisma.recommendation.create({
      data: {
        farmId: northFarm.id,
        caseId: baselineCase.id,
        createdById: supervisorNorth.id,
        actionText: 'فحص انتظام الري وتقليم الأوراق المصابة بشدة وعرض العينة على مختص زراعي قبل أي تدخل كيميائي.',
        reason: 'تشابه أعراض التبقع مع الإجهاد المائي أو الإصابات الفطرية يستدعي معاينة موثقة قبل وصف أي مبيد.',
        scientificSource: 'دليل إرشاد الحمضيات UF/IFAS ومنهجية FAO 56 للري',
        applicationConditions: 'تنفّذ في الصباح الباكر مع تعقيم أدوات التقليم وتوثيق النتيجة بعد 7 أيام.',
        priority: PriorityLevel.HIGH,
        reviewStatus: ReviewStatus.APPROVED,
      },
    });

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 3);

    await prisma.fieldTask.create({
      data: {
        taskCode: 'TASK-014',
        farmId: northFarm.id,
        caseId: baselineCase.id,
        assigneeId: supervisorNorth.id,
        assignedById: supervisorNorth.id,
        title: 'إعادة معاينة الشجرة TREE-024 وتوثيق حالة الأوراق',
        instructions: 'فحص الأوراق الحديثة ومقارنة شدة البقع بعد ضبط الري وتقليم الفروع المتضررة.',
        dueDate,
        status: TaskStatus.PENDING,
      },
    });

    await prisma.farmOperation.create({
      data: {
        farmId: northFarm.id,
        zoneId: zoneSQ07.id,
        treeId: tree024.id,
        caseId: baselineCase.id,
        executorId: supervisorNorth.id,
        operationType: OperationType.PRUNING,
        quantity: 1,
        unit: 'شجرة',
        notes: 'تقليم خفيف للأغصان السفلية المصابة وتحسين التهوية.',
      },
    });

    await prisma.alert.create({
      data: {
        farmId: northFarm.id,
        caseId: baselineCase.id,
        title: 'حالة زراعية عالية الأولوية — TREE-024',
        reason: 'تحتاج الشجرة TREE-024 في المربع SQ-07 إلى متابعة ميدانية ومراجعة المالك.',
        priority: PriorityLevel.HIGH,
        status: AlertStatus.UNREAD,
      },
    });

    await prisma.report.create({
      data: {
        reportCode: 'RPT-3048',
        version: 1,
        farmId: northFarm.id,
        caseId: baselineCase.id,
        createdById: supervisorNorth.id,
        title: 'تقرير متابعة المربع الشمالي SQ-07',
        snapshotJson: {
          farmName: northFarm.name,
          totalTrees: 3,
          inspectedTrees: 1,
          openCases: 1,
          pendingTasks: 1,
          note: 'نسخة مرجعية ابتدائية مولّدة من بيانات قاعدة البيانات.',
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        farmId: northFarm.id,
        actorId: admin.id,
        action: 'SEED_INIT',
        resourceType: 'Farm',
        resourceId: northFarm.id,
        details: { message: 'تهيئة البيانات المرجعية الأولية لمزرعتين معزولتين' },
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
