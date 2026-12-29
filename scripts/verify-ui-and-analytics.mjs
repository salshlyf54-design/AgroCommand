/**
 * Live verification of the redesigned AgroCommand UI assets, SPA routes,
 * Dashboard PostgreSQL analytics (Web 1920-7), Zone Analysis endpoint (Web 1920-6),
 * and Visual Citrus Disease Atlas photos served via Docker (http://localhost:3000).
 */
const WEB_URL = process.env.WEB_URL || 'http://localhost:3000';
const API_URL = process.env.API_URL || `${WEB_URL}/api/v1`;

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  [PASS] ${msg}`);
}

async function run() {
  console.log(`Verifying AgroCommand redesigned UI & live analytics at ${WEB_URL}...\n`);

  // 1. Verify SPA HTML routes (RTL + Cairo font)
  for (const route of ['/', '/zones', '/inspections', '/cases']) {
    const res = await fetch(`${WEB_URL}${route}`);
    const html = await res.text();
    assert(
      res.status === 200 && html.includes('dir="rtl"') && html.includes('Cairo'),
      `SPA route ${route} returns 200 OK with RTL + Cairo Arabic typography`,
    );
  }

  // 2. Verify all 9 custom visual assets (Logo + Aerial Orchard + 6 Disease Macro Photos)
  const expectedImages = [
    '/images/agrocommand-logo.png',
    '/images/orchard-hero.jpg',
    '/images/orchard-plot.jpg',
    '/images/disease-yellowing.jpg',
    '/images/disease-canker.jpg',
    '/images/disease-leafminer.jpg',
    '/images/disease-psyllid.jpg',
    '/images/disease-wilting.jpg',
    '/images/disease-healthy.jpg',
  ];

  for (const imgPath of expectedImages) {
    const res = await fetch(`${WEB_URL}${imgPath}`);
    const buf = await res.arrayBuffer();
    const ct = res.headers.get('content-type') || '';
    assert(
      res.status === 200 && ct.startsWith('image/') && buf.byteLength > 50000,
      `Image ${imgPath} served 200 OK (${ct}, ${Math.round(buf.byteLength / 1024)} KB)`,
    );
  }

  // 3. Authenticate as Owner (North) and verify live Dashboard analytics (Web 1920-7)
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'owner.north@agrocommand.local',
      password: 'Owner@123',
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200 && loginData.accessToken, 'Owner login succeeded for live dashboard check');
  const authHeaders = { Authorization: `Bearer ${loginData.accessToken}` };

  const dashRes = await fetch(`${API_URL}/dashboard/summary`, { headers: authHeaders });
  const dash = await dashRes.json();
  assert(dashRes.status === 200, 'GET /dashboard/summary returned 200 OK');
  assert(
    typeof dash.metrics?.overallHealthPercent === 'number' &&
      dash.metrics.overallHealthPercent >= 0 &&
      dash.metrics.overallHealthPercent <= 100,
    `Live overallHealthPercent computed from PostgreSQL: ${dash.metrics?.overallHealthPercent}%`,
  );
  assert(Array.isArray(dash.sevenDayTrend) && dash.sevenDayTrend.length === 7, 'Live 7-day health trend has 7 daily points');
  assert(
    dash.healthDistribution && typeof dash.healthDistribution.HEALTHY === 'number',
    `Live tree healthDistribution returned (HEALTHY=${dash.healthDistribution.HEALTHY}, ATTENTION=${dash.healthDistribution.ATTENTION}, WARNING=${dash.healthDistribution.WARNING}, CRITICAL=${dash.healthDistribution.CRITICAL})`,
  );
  assert(
    dash.ageDistribution && typeof dash.ageDistribution.mature === 'number',
    `Live tree ageDistribution returned (young=${dash.ageDistribution.young}, medium=${dash.ageDistribution.medium}, mature=${dash.ageDistribution.mature})`,
  );
  assert(
    Array.isArray(dash.diseaseAtlas) &&
      dash.diseaseAtlas.length === 6 &&
      dash.diseaseAtlas.every((d) => d.imageUrl.startsWith('/images/disease-') && typeof d.observedCount === 'number'),
    `Visual Disease Atlas returned ${dash.diseaseAtlas.length} citrus conditions with live observedCount`,
  );
  assert(
    Array.isArray(dash.zonesBreakdown) &&
      dash.zonesBreakdown.length >= 1 &&
      typeof dash.zonesBreakdown[0].healthScorePercent === 'number',
    `Live zonesBreakdown returned ${dash.zonesBreakdown.length} zones with healthScorePercent`,
  );

  // 4. Verify Zone Analysis endpoint (Web 1920-6)
  const zoneId = dash.zonesBreakdown[0].id;
  const zoneRes = await fetch(`${API_URL}/zones/${zoneId}`, { headers: authHeaders });
  const zoneDetail = await zoneRes.json();
  assert(
    zoneRes.status === 200 &&
      Array.isArray(zoneDetail.trees) &&
      Array.isArray(zoneDetail.inspections) &&
      Array.isArray(zoneDetail.cases),
    `GET /zones/${zoneDetail.code} returned live trees (${zoneDetail.trees.length}), inspections (${zoneDetail.inspections.length}), and cases (${zoneDetail.cases.length})`,
  );

  console.log('\nALL REDESIGNED UI ASSETS & LIVE POSTGRESQL ANALYTICS VERIFIED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
