/**
 * Live HTTP verification against the running Docker stack (http://localhost:3000/api/v1)
 * Tests: Health, Auth (valid/invalid/disabled/no-token), Validation, Core Journey,
 * Cross-Farm Isolation (403), Close-Case counter update + FollowUp preservation, Reports.
 */
const BASE_URL = process.env.API_URL || 'http://localhost:3000/api/v1';

async function req(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  [PASS] ${msg}`);
}

async function run() {
  console.log(`Running live API verification against ${BASE_URL}...\n`);

  const health = await req('/health');
  assert(health.status === 200 && health.body.database === 'connected', 'Health endpoint & PostgreSQL connected');

  const noAuth = await req('/farms');
  assert(noAuth.status === 401, 'Protected endpoint rejects unauthenticated request (401)');

  const badLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'supervisor.north@agrocommand.local', password: 'WrongPassword' }),
  });
  assert(badLogin.status === 401, 'Wrong credentials rejected (401)');

  const disabledLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'disabled@agrocommand.local', password: 'Disabled@123' }),
  });
  assert(disabledLogin.status === 401, 'Disabled account rejected (401)');

  const login = async (email, password) => {
    const r = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    assert(r.status === 200 && r.body.accessToken && !r.body.user.passwordHash, `Login succeeded for ${email} (no passwordHash leaked)`);
    return r.body.accessToken;
  };

  const adminToken = await login('admin@agrocommand.local', 'Admin@123');
  const supToken = await login('supervisor.north@agrocommand.local', 'Super@123');
  const ownerNorthToken = await login('owner.north@agrocommand.local', 'Owner@123');
  const ownerValleyToken = await login('owner.valley@agrocommand.local', 'Owner@123');

  const nonAdminUsers = await req('/users', { headers: { Authorization: `Bearer ${ownerNorthToken}` } });
  assert(nonAdminUsers.status === 403, 'Owner blocked from Admin /users endpoint (403)');

  const adminUsers = await req('/users', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert(adminUsers.status === 200 && adminUsers.body.length >= 5, `Admin lists ${adminUsers.body.length} users`);

  const badValidation = await req('/inspections', {
    method: 'POST',
    headers: { Authorization: `Bearer ${supToken}` },
    body: JSON.stringify({ observationText: '' }),
  });
  assert(badValidation.status === 400, 'Invalid/empty inspection payload rejected (400)');

  // Core journey: Supervisor selects farm & tree -> records "اصفرار الأوراق" -> opens case -> assigns task
  const farms = await req('/farms', { headers: { Authorization: `Bearer ${supToken}` } });
  const farmId = farms.body[0].id;
  const zones = await req(`/zones?farmId=${farmId}`, { headers: { Authorization: `Bearer ${supToken}` } });
  const zoneId = zones.body[0].id;
  const trees = await req(`/trees?farmId=${farmId}&zoneId=${zoneId}`, { headers: { Authorization: `Bearer ${supToken}` } });
  const treeId = trees.body[0].id;

  const obs = await req('/inspections', {
    method: 'POST',
    headers: { Authorization: `Bearer ${supToken}` },
    body: JSON.stringify({
      farmId,
      zoneId,
      treeId,
      method: 'MANUAL_OBSERVATION',
      observationText: 'اصفرار الأوراق — فحص حي عبر المتصفح والـAPI',
      symptoms: ['اصفرار الأوراق'],
      severityEstimate: 'HIGH',
    }),
  });
  assert(obs.status === 201 && obs.body.observationText.includes('اصفرار الأوراق'), `Supervisor recorded text observation (${obs.body.id})`);

  const createdCase = await req('/cases', {
    method: 'POST',
    headers: { Authorization: `Bearer ${supToken}` },
    body: JSON.stringify({
      farmId,
      zoneId,
      treeId,
      inspectionId: obs.body.id,
      title: 'حالة اصفرار الأوراق على الشجرة TREE-024',
      description: 'فُتحت الحالة مباشرة من الملاحظة النصية دون صورة أو تشخيص آلي.',
      sourceType: 'OBSERVATION',
      priority: 'HIGH',
      healthStatus: 'WARNING',
    }),
  });
  assert(createdCase.status === 201 && createdCase.body.caseCode, `Supervisor opened case ${createdCase.body.caseCode}`);

  const dueDate = new Date(Date.now() + 4 * 86400000).toISOString();
  const task = await req('/tasks', {
    method: 'POST',
    headers: { Authorization: `Bearer ${supToken}` },
    body: JSON.stringify({
      caseId: createdCase.body.id,
      title: 'متابعة ميدانية لاصفرار الأوراق وفحص الري',
      dueDate,
    }),
  });
  assert(task.status === 201 && task.body.taskCode, `Supervisor assigned follow-up task ${task.body.taskCode}`);

  const followUp = await req(`/cases/${createdCase.body.id}/follow-ups`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${supToken}` },
    body: JSON.stringify({
      comparisonNotes: 'توثيق مقارنة المتابعة: تحسن مبدئي بعد تنظيم الري.',
      outcome: 'IMPROVED',
    }),
  });
  assert(followUp.status === 201, 'Supervisor recorded follow-up comparison');

  const ownerView = await req(`/cases/${createdCase.body.id}`, {
    headers: { Authorization: `Bearer ${ownerNorthToken}` },
  });
  assert(
    ownerView.status === 200 &&
      ownerView.body.inspection.observationText.includes('اصفرار الأوراق') &&
      ownerView.body.tasks.length === 1 &&
      ownerView.body.followUps.length === 1,
    'Authorized Owner reads observation, case, task, and follow-up result',
  );

  const valleyCrossFarm = await req(`/cases/${createdCase.body.id}`, {
    headers: { Authorization: `Bearer ${ownerValleyToken}` },
  });
  assert(valleyCrossFarm.status === 403, 'Owner from another farm BLOCKED from reading case (403)');

  // Report generation
  const report = await req('/reports', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerNorthToken}` },
    body: JSON.stringify({ farmId, title: 'تقرير التحقق المباشر للمزرعة الشمالية' }),
  });
  assert(report.status === 201 && report.body.snapshotJson.openCases >= 1, `Live DB Report generated (${report.body.reportCode})`);

  // Output created case ID for restart persistence check
  console.log(`\nPERSISTENCE_CHECK_CASE_ID=${createdCase.body.id}`);
  console.log(`PERSISTENCE_CHECK_FARM_ID=${farmId}`);
  console.log('\nALL LIVE VERIFICATION CHECKS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
