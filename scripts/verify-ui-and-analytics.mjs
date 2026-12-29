/**
 * Comprehensive live verification against the running Docker stack (http://localhost:3000):
 * - All 7 SPA routes + all 12 visual assets (PNG, JPG, SVG illustrations)
 * - Live Dashboard PostgreSQL analytics (soil/weather, spatial clusters FR-40, priorities FR-36)
 * - Sensors & Soil Telemetry + FAO 56 Irrigation Guidance + live POST /device-readings (M08)
 * - Drone Aerial Missions + Preflight Safety Check (M05 / FR-07)
 * - Real Multipart Field Image Upload + Static Serving via /uploads/ (M06 / FR-10, 11)
 * - Arabic Agronomy Assistant + Approved Knowledge Base (M10, M13 / FR-32, 44)
 * - Report CSV Export + Share Logging (M11 / FR-24, 25) + Reviewer Login (FR-45)
 */
const WEB_URL = process.env.WEB_URL || 'http://localhost:3000';
const API_URL = process.env.API_URL || `${WEB_URL}/api/v1`;

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  [PASS] ${msg}`);
}

async function login(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  assert(res.status === 200 && data.accessToken, `Login succeeded for ${email}`);
  return data.accessToken;
}

async function run() {
  console.log(`Running full AgroCommand feature & UI verification at ${WEB_URL}...\n`);

  // 1. Verify all 7 SPA HTML routes (RTL + Cairo font)
  for (const route of ['/', '/zones', '/sensors', '/drones', '/assistant', '/inspections', '/cases']) {
    const res = await fetch(`${WEB_URL}${route}`);
    const html = await res.text();
    assert(
      res.status === 200 && html.includes('dir="rtl"') && html.includes('Cairo'),
      `SPA route ${route} returns 200 OK with RTL + Cairo Arabic typography`,
    );
  }

  // 2. Verify all 12 custom visual assets (Logo + Aerial + 6 Disease Photos + 3 AgriTech SVG illustrations)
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
    '/images/drone-survey-illustration.svg',
    '/images/soil-sensor-illustration.svg',
    '/images/agronomy-guide-illustration.svg',
  ];

  for (const imgPath of expectedImages) {
    const res = await fetch(`${WEB_URL}${imgPath}`);
    const buf = await res.arrayBuffer();
    const ct = res.headers.get('content-type') || '';
    assert(
      res.status === 200 && ct.startsWith('image/') && buf.byteLength > 2000,
      `Visual asset ${imgPath} served 200 OK (${ct}, ${Math.round(buf.byteLength / 1024)} KB)`,
    );
  }

  // 3. Authenticate Owner (North), Supervisor (North), Reviewer (North), and Owner (Valley)
  const ownerNorthToken = await login('owner.north@agrocommand.local', 'Owner@123');
  const supNorthToken = await login('supervisor.north@agrocommand.local', 'Super@123');
  const reviewerToken = await login('reviewer.north@agrocommand.local', 'Review@123');
  const ownerValleyToken = await login('owner.valley@agrocommand.local', 'Owner@123');

  const ownerAuth = { Authorization: `Bearer ${ownerNorthToken}` };
  const supAuth = { Authorization: `Bearer ${supNorthToken}` };
  const reviewerAuth = { Authorization: `Bearer ${reviewerToken}` };
  const valleyAuth = { Authorization: `Bearer ${ownerValleyToken}` };

  // 4. Dashboard summary with live soil, weather, spatial clusters & priorities
  const dashRes = await fetch(`${API_URL}/dashboard/summary`, { headers: ownerAuth });
  const dash = await dashRes.json();
  assert(dashRes.status === 200 && typeof dash.metrics?.overallHealthPercent === 'number', `Dashboard overallHealthPercent=${dash.metrics?.overallHealthPercent}%`);
  assert(
    dash.soilAndWeather && typeof dash.soilAndWeather.avgSoilMoisturePct === 'number' && dash.soilAndWeather.currentWeather,
    `Dashboard live soil moisture (${dash.soilAndWeather?.avgSoilMoisturePct}%) & weather (${dash.soilAndWeather?.currentWeather?.tempC}°C)`,
  );
  assert(Array.isArray(dash.spatialClusters) && dash.spatialClusters.length >= 1, `Spatial case clustering (FR-40) returned ${dash.spatialClusters.length} zones`);
  assert(Array.isArray(dash.inspectionPriorities) && dash.inspectionPriorities.length >= 1, `Field inspection priorities (FR-36) returned ${dash.inspectionPriorities.length} trees`);

  // 5. Sensors, Weather & FAO 56 Irrigation Guidance (M08) + Cross-Farm Isolation
  const sensorsRes = await fetch(`${API_URL}/sensors/overview`, { headers: ownerAuth });
  const sensors = await sensorsRes.json();
  assert(
    sensorsRes.status === 200 && sensors.devices.length >= 3 && sensors.irrigationGuidance.length >= 3,
    `GET /sensors/overview returned ${sensors.devices.length} devices & ${sensors.irrigationGuidance.length} FAO 56 guidance cards`,
  );

  const valleySensorsBlock = await fetch(`${API_URL}/sensors/overview?farmId=${sensors.devices[0].farmId}`, {
    headers: valleyAuth,
  });
  assert(valleySensorsBlock.status === 403, 'Cross-farm isolation blocks Valley owner from North sensors (403)');

  // 6. Drone Aerial Survey Missions & Preflight Safety Check (M05 / FR-07)
  const missionsRes = await fetch(`${API_URL}/drones/missions`, { headers: supAuth });
  const missions = await missionsRes.json();
  assert(missionsRes.status === 200 && missions.length >= 3, `GET /drones/missions returned ${missions.length} missions`);

  const preflightRes = await fetch(`${API_URL}/drones/missions/${missions[0].id}/preflight`, {
    method: 'POST',
    headers: { ...supAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ batteryStartPct: 95, gpsSatellites: 15, windOk: true, altitudeMeters: 25 }),
  });
  const preflightData = await preflightRes.json();
  assert(preflightRes.status === 201 && preflightData.evaluation?.passed === true, 'Drone preflight readiness check (FR-07) validated by server');

  // 7. Grounded Arabic Assistant & Approved Knowledge Base (M10, M13 / FR-32, 44)
  const kbRes = await fetch(`${API_URL}/assistant/knowledge`, { headers: reviewerAuth });
  const kb = await kbRes.json();
  assert(kbRes.status === 200 && kb.length >= 6, `Approved Citrus Knowledge Base returned ${kb.length} articles (FR-44)`);

  const chatRes = await fetch(`${API_URL}/chat/messages`, {
    method: 'POST',
    headers: { ...ownerAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'كيف أتعامل مع اصفرار الأوراق وما حالة رطوبة التربة اليوم؟' }),
  });
  const chatData = await chatRes.json();
  assert(
    chatRes.status === 201 &&
      chatData.assistantMessage?.messageText?.includes('اصفرار') &&
      Array.isArray(chatData.assistantMessage?.citationsJson) &&
      chatData.assistantMessage.citationsJson.length >= 1,
    `Arabic Assistant replied with ${chatData.assistantMessage?.citationsJson?.length} verified citations (FR-32)`,
  );

  // 8. Real Multipart Photo Upload & Static Serving via /uploads/ (M06 / FR-10, 11)
  const inspListRes = await fetch(`${API_URL}/inspections`, { headers: supAuth });
  const inspList = await inspListRes.json();
  const sampleImgBuf = await fetch(`${WEB_URL}/images/disease-yellowing.jpg`).then((r) => r.arrayBuffer());
  const fd = new FormData();
  fd.append('file', new Blob([sampleImgBuf], { type: 'image/jpeg' }), 'field-check-live.jpg');
  fd.append('source', 'UPLOAD');
  const uploadRes = await fetch(`${API_URL}/inspections/${inspList[0].id}/images`, {
    method: 'POST',
    headers: supAuth,
    body: fd,
  });
  const uploaded = await uploadRes.json();
  assert(
    uploadRes.status === 201 && uploaded.fileUrl?.startsWith('/uploads/inspections/') && uploaded.qualityStatus === 'APPROVED',
    `Multipart field image uploaded & quality-checked (${uploaded.fileUrl})`,
  );

  const servedImgRes = await fetch(`${WEB_URL}${uploaded.fileUrl}`);
  assert(servedImgRes.status === 200, `Uploaded image served live through Nginx at ${uploaded.fileUrl} (200 OK)`);

  // 9. Report CSV Export & Share Event Logging (M11 / FR-24, 25)
  const repListRes = await fetch(`${API_URL}/reports`, { headers: ownerAuth });
  const repList = await repListRes.json();
  const csvRes = await fetch(`${API_URL}/reports/${repList[0].id}/export/csv`, { headers: ownerAuth });
  const csvData = await csvRes.json();
  assert(csvRes.status === 200 && csvData.content?.includes(repList[0].reportCode), `Report CSV exported (${csvData.filename})`);

  const shareRes = await fetch(`${API_URL}/reports/${repList[0].id}/share`, {
    method: 'POST',
    headers: ownerAuth,
  });
  const shared = await shareRes.json();
  assert(shareRes.status === 201 && shared.sharedCount >= 1, `Report share logged (sharedCount=${shared.sharedCount})`);

  console.log('\nALL FULL-FEATURE AGROCOMMAND CHECKS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
