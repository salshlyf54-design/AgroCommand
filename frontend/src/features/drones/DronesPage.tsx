import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Compass,
  Navigation,
  Play,
  Plus,
  Radar,
  RefreshCw,
  Satellite,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr } from '../../shared/components/StatusBadge';
import { DroneMissionItem, FarmSummary, ZoneRecord } from '../../types/domain';

const MISSION_STATUS_MAP: Record<DroneMissionItem['status'], { label: string; cls: string }> = {
  PLANNED: { label: 'مخططة (بانتظار فحص الجاهزية)', cls: 'badge-muted' },
  PREFLIGHT_OK: { label: 'جاهزة للإقلاع', cls: 'badge-info' },
  IN_FLIGHT: { label: 'قيد الطيران والمسح الجوي', cls: 'badge-warning' },
  COMPLETED: { label: 'مكتملة بنجاح', cls: 'badge-success' },
  ABORTED: { label: 'متوقفة / ملغاة بأمان', cls: 'badge-danger' },
};

export const DronesPage: React.FC = () => {
  const { isAdmin, isOwner, isSupervisor } = useAuth();
  const canOperate = isAdmin || isOwner || isSupervisor;

  const [missions, setMissions] = useState<DroneMissionItem[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Mission Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    farmId: '',
    zoneId: '',
    missionTitle: '',
    droneModel: 'DJI Mavic 3 Multispectral',
    objective: 'مسح جوي لرصد تغيّر لون الغطاء الخضري وتوجيه الفحص الميداني',
    altitudeMeters: '25',
  });

  // Preflight Check Modal
  const [preflightTarget, setPreflightTarget] = useState<DroneMissionItem | null>(null);
  const [preflightForm, setPreflightForm] = useState({
    batteryStartPct: '92',
    gpsSatellites: '15',
    windOk: true,
    altitudeMeters: '25',
  });

  // Complete Mission Modal
  const [completeTarget, setCompleteTarget] = useState<DroneMissionItem | null>(null);
  const [completeForm, setCompleteForm] = useState({
    capturedImagesCount: '20',
    notes: 'اكتمل المسح الجوي بنجاح وتغطية كاملة لصفوف القطاع.',
    createAerialInspection: true,
    observationSummary: '',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [mList, fList, zList] = await Promise.all([
        api.get<DroneMissionItem[]>('/drones/missions'),
        api.get<FarmSummary[]>('/farms'),
        api.get<ZoneRecord[]>('/zones'),
      ]);
      setMissions(mList);
      setFarms(fList);
      setZones(zList);
      if (fList.length > 0 && !createForm.farmId) {
        const fId = fList[0].id;
        const firstZ = zList.find((z) => z.farmId === fId)?.id || '';
        setCreateForm((p) => ({ ...p, farmId: fId, zoneId: firstZ }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل مهام الطيران.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/drones/missions', {
        farmId: createForm.farmId,
        zoneId: createForm.zoneId,
        missionTitle: createForm.missionTitle,
        droneModel: createForm.droneModel,
        objective: createForm.objective,
        altitudeMeters: Number(createForm.altitudeMeters),
      });
      setSuccess('تم إنشاء وتخطيط مهمة المسح الجوي؛ الخطوة التالية هي فحص جاهزية الإقلاع.');
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إنشاء مهمة الطيران.');
    }
  };

  const handlePreflightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preflightTarget) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post<{ mission: DroneMissionItem; evaluation: { passed: boolean; failures: string[] } }>(
        `/drones/missions/${preflightTarget.id}/preflight`,
        {
          batteryStartPct: Number(preflightForm.batteryStartPct),
          gpsSatellites: Number(preflightForm.gpsSatellites),
          windOk: preflightForm.windOk,
          altitudeMeters: Number(preflightForm.altitudeMeters),
        },
      );
      if (res.evaluation.passed) {
        setSuccess(`اجتازت المهمة ${res.mission.missionCode} فحص الجاهزية وأصبحت جاهزة للإقلاع الفوري.`);
      } else {
        setError(`تعذّر اعتماد الجاهزية: ${res.evaluation.failures.join(' · ')}`);
      }
      setPreflightTarget(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تنفيذ فحص الجاهزية.');
    }
  };

  const handleStartFlight = async (mission: DroneMissionItem) => {
    setError('');
    setSuccess('');
    try {
      await api.post(`/drones/missions/${mission.id}/start`);
      setSuccess(`انطلقت مهمة المسح الجوي ${mission.missionCode} فوق القطاع ${mission.zone.code}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر بدء الطيران.');
    }
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeTarget) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post<{ mission: DroneMissionItem; createdInspectionId: string | null }>(
        `/drones/missions/${completeTarget.id}/complete`,
        {
          capturedImagesCount: Number(completeForm.capturedImagesCount),
          notes: completeForm.notes,
          createAerialInspection: completeForm.createAerialInspection,
          observationSummary: completeForm.observationSummary || undefined,
        },
      );
      setSuccess(
        res.createdInspectionId
          ? `اكتملت المهمة ${res.mission.missionCode} وتم إنشاء سجل فحص جوي تلقائيًا في صفحة الفحوص.`
          : `اكتملت المهمة ${res.mission.missionCode} وتوثيق الصور الملتقطة بنجاح.`,
      );
      setCompleteTarget(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إكمال المهمة.');
    }
  };

  const handleAbort = async (mission: DroneMissionItem) => {
    const reason = window.prompt('أدخل سبب الإيقاف/الإلغاء الآمن للمهمة:', 'تغيّر سرعة الرياح في الموقع');
    if (!reason) return;
    try {
      await api.post(`/drones/missions/${mission.id}/abort`, { reason });
      setSuccess(`تم إيقاف المهمة ${mission.missionCode} وتوثيق السبب في سجل التدقيق.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إلغاء المهمة.');
    }
  };

  const completedCount = missions.filter((m) => m.status === 'COMPLETED').length;
  const activeCount = missions.filter((m) => m.status === 'IN_FLIGHT' || m.status === 'PREFLIGHT_OK').length;
  const totalImages = missions.reduce((acc, m) => acc + m.capturedImagesCount, 0);

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Hero Section with Custom Drone Survey Visual */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          background: 'linear-gradient(125deg, #0A2E1D 0%, #165B34 65%, #1E7946 100%)',
          color: '#FFFFFF',
          border: 'none',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 1.35fr) minmax(240px, 1fr)',
            gap: 20,
            alignItems: 'center',
            padding: 22,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 999,
                background: 'rgba(255,225,102,0.18)',
                color: '#FFE166',
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              <Radar size={14} /> وحدة M05 / M06 · مهام الطيران المسحي بالدرون (FR-07..10)
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
              إدارة وجدولة وبدء مهام المسح الجوي لمزارع الليمون
            </h2>
            <p style={{ fontSize: 13.5, color: 'rgba(234,244,238,0.86)', lineHeight: 1.7, marginBottom: 16 }}>
              فحص جاهزية إلزامي قبل الإقلاع (البطارية ≥ 40%، أقمار GPS ≥ 8، سلامة الرياح)، ثم تتبّع التقدّم وربط نتائج المسح الجوي مباشرةً بصفحة الفحوص والحالات.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {canOperate && (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#FFE166', color: '#0F3220', fontWeight: 800 }}
                  onClick={() => setCreateOpen(true)}
                >
                  <Plus size={16} /> تخطيط مهمة طيران جديدة
                </button>
              )}
              <button
                type="button"
                className="btn"
                style={{ background: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}
                onClick={loadAll}
              >
                <RefreshCw size={15} /> تحديث الحالة
              </button>
            </div>
          </div>

          <div>
            <img
              src="/images/drone-survey-illustration.svg"
              alt="مسح جوي بالدرون لمزرعة الليمون"
              style={{
                width: '100%',
                maxHeight: 200,
                objectFit: 'cover',
                borderRadius: 16,
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            />
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">إجمالي مهام المسح</div>
          <div className="kpi-value">{missions.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">جاهزة للإقلاع / قيد الطيران</div>
          <div className="kpi-value" style={{ color: '#0B5D8A' }}>{activeCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">مهام مسح مكتملة</div>
          <div className="kpi-value" style={{ color: '#0F6A38' }}>{completedCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">الصور الجوية الموثّقة</div>
          <div className="kpi-value" style={{ color: '#B45F06' }}>{totalImages}</div>
        </div>
      </div>

      {/* Missions Control Grid */}
      {loading ? (
        <div className="card empty-state">جارٍ تحميل مهام الطيران من PostgreSQL...</div>
      ) : missions.length === 0 ? (
        <div className="card empty-state">لا توجد مهام طيران مسجلة بعد.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          {missions.map((m) => {
            const st = MISSION_STATUS_MAP[m.status];
            return (
              <div key={m.id} className="card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 15.5, color: '#142F20' }}>{m.missionCode}</strong>
                      <span className="badge badge-info">{m.zone.code}</span>
                    </div>
                    <div style={{ fontWeight: 700, marginTop: 4 }}>{m.missionTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {m.farm.name} · {m.droneModel}
                    </div>
                  </div>
                  <span className={`badge ${st.cls}`}>{st.label}</span>
                </div>

                {/* Visual Flight Corridor Preview */}
                <div
                  style={{
                    position: 'relative',
                    height: 112,
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid var(--border)',
                  }}
                >
                  <img
                    src="/images/orchard-plot.jpg"
                    alt={m.zone.code}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.75)' }}
                  />
                  <svg
                    viewBox="0 0 320 112"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                  >
                    <path
                      d="M 28 24 L 292 24 L 292 56 L 28 56 L 28 88 L 292 88"
                      fill="none"
                      stroke={m.status === 'COMPLETED' ? '#38D39F' : '#FFE166'}
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                    <circle cx="28" cy="24" r="5" fill="#FFE166" />
                    <circle cx="292" cy="88" r="5" fill="#38D39F" />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 8,
                      right: 10,
                      background: 'rgba(13,53,34,0.85)',
                      color: '#FFFFFF',
                      padding: '3px 9px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    الارتفاع: {m.altitudeMeters} م · التقدّم: {m.progressPercent}%
                  </div>
                </div>

                {/* Telemetry Readiness Strip */}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12, color: '#2E4739' }}>
                  <span className="badge badge-muted">
                    <BatteryCharging size={13} color={m.batteryStartPct >= 40 ? '#1B8244' : '#D9383A'} /> بطارية {m.batteryStartPct}%
                  </span>
                  <span className="badge badge-muted">
                    <Satellite size={13} color={m.gpsSatellites >= 8 ? '#0B5D8A' : '#D9383A'} /> {m.gpsSatellites} قمر GPS
                  </span>
                  <span className="badge badge-muted">
                    <Wind size={13} color={m.windOk ? '#1B8244' : '#D9383A'} /> {m.windOk ? 'الرياح آمنة' : 'رياح غير آمنة'}
                  </span>
                  <span className="badge badge-muted">
                    <Camera size={13} /> {m.capturedImagesCount} صورة
                  </span>
                </div>

                {/* Progress Bar */}
                <div style={{ height: 7, background: '#E6EFEA', borderRadius: 999, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${m.progressPercent}%`,
                      height: '100%',
                      background: m.status === 'ABORTED' ? '#D9383A' : 'linear-gradient(90deg, #1B8244, #38D39F)',
                      borderRadius: 999,
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                {m.notes && (
                  <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5 }}>{m.notes}</div>
                )}

                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  المشغّل: {m.operator.fullName} · الموعد: {formatDateAr(m.scheduledAt)}
                </div>

                {/* Action Buttons */}
                {canOperate && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    {(m.status === 'PLANNED' || m.status === 'PREFLIGHT_OK') && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setPreflightTarget(m);
                          setPreflightForm({
                            batteryStartPct: String(m.batteryStartPct),
                            gpsSatellites: String(m.gpsSatellites),
                            windOk: m.windOk,
                            altitudeMeters: String(m.altitudeMeters),
                          });
                        }}
                      >
                        <ShieldCheck size={14} /> فحص الجاهزية
                      </button>
                    )}

                    {m.status === 'PREFLIGHT_OK' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleStartFlight(m)}>
                        <Play size={14} /> بدء الطيران الآن
                      </button>
                    )}

                    {(m.status === 'IN_FLIGHT' || m.status === 'PREFLIGHT_OK') && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ background: '#0E7B5B' }}
                        onClick={() => {
                          setCompleteTarget(m);
                          setCompleteForm({
                            capturedImagesCount: '22',
                            notes: `اكتمل المسح الجوي للقطاع ${m.zone.code} بنجاح.`,
                            createAerialInspection: true,
                            observationSummary: `مسح جوي مكتمل (${m.missionCode}) للقطاع ${m.zone.code}: تم مسح صفوف الليمون وتحديد نقاط الفحص القريب.`,
                          });
                        }}
                      >
                        <CheckCircle2 size={14} /> إكمال وربط الفحص
                      </button>
                    )}

                    {m.status !== 'COMPLETED' && m.status !== 'ABORTED' && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleAbort(m)}>
                        <AlertOctagon size={14} /> إيقاف
                      </button>
                    )}

                    <Link to={`/zones/${m.zoneId}`} className="btn btn-secondary btn-sm">
                      <Navigation size={13} /> خريطة القطاع
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Mission Modal */}
      <Modal open={createOpen} title="تخطيط مهمة طيران مسحي بالدرون (FR-08)" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateMission}>
          <div className="form-grid">
            <div className="field">
              <label>المزرعة *</label>
              <select
                className="select"
                required
                value={createForm.farmId}
                onChange={(e) => {
                  const fId = e.target.value;
                  const firstZ = zones.find((z) => z.farmId === fId)?.id || '';
                  setCreateForm({ ...createForm, farmId: fId, zoneId: firstZ });
                }}
              >
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>القطاع المستهدف *</label>
              <select className="select" required value={createForm.zoneId} onChange={(e) => setCreateForm({ ...createForm, zoneId: e.target.value })}>
                {zones.filter((z) => z.farmId === createForm.farmId).map((z) => (
                  <option key={z.id} value={z.id}>{z.code} — {z.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>عنوان المهمة *</label>
            <input className="input" required placeholder="مثال: مسح جوي لصحة الأشجار في SQ-07" value={createForm.missionTitle} onChange={(e) => setCreateForm({ ...createForm, missionTitle: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>طراز الطائرة (الدرون)</label>
              <input className="input" value={createForm.droneModel} onChange={(e) => setCreateForm({ ...createForm, droneModel: e.target.value })} />
            </div>
            <div className="field">
              <label>ارتفاع المسح (10–120 م)</label>
              <input className="input" type="number" min={10} max={120} value={createForm.altitudeMeters} onChange={(e) => setCreateForm({ ...createForm, altitudeMeters: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>هدف المهمة</label>
            <textarea className="textarea" value={createForm.objective} onChange={(e) => setCreateForm({ ...createForm, objective: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ المهمة المخططة</button>
        </form>
      </Modal>

      {/* Preflight Check Modal */}
      <Modal
        open={Boolean(preflightTarget)}
        title={preflightTarget ? `فحص جاهزية الإقلاع — ${preflightTarget.missionCode} (FR-07)` : ''}
        onClose={() => setPreflightTarget(null)}
      >
        <form onSubmit={handlePreflightSubmit}>
          <div className="alert alert-info">
            <Compass size={16} />
            <div>يتحقق الخادم من: البطارية ≥ 40%، إشارة GPS ≥ 8 أقمار، سرعة الرياح آمنة، والارتفاع بين 10 و120 مترًا.</div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>نسبة البطارية (%) *</label>
              <input className="input" type="number" min={0} max={100} required value={preflightForm.batteryStartPct} onChange={(e) => setPreflightForm({ ...preflightForm, batteryStartPct: e.target.value })} />
            </div>
            <div className="field">
              <label>عدد أقمار GPS *</label>
              <input className="input" type="number" min={0} max={30} required value={preflightForm.gpsSatellites} onChange={(e) => setPreflightForm({ ...preflightForm, gpsSatellites: e.target.value })} />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>الارتفاع المعتمد (م)</label>
              <input className="input" type="number" min={10} max={120} value={preflightForm.altitudeMeters} onChange={(e) => setPreflightForm({ ...preflightForm, altitudeMeters: e.target.value })} />
            </div>
            <div className="field" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 22 }}>
              <input id="windOk" type="checkbox" checked={preflightForm.windOk} onChange={(e) => setPreflightForm({ ...preflightForm, windOk: e.target.checked })} />
              <label htmlFor="windOk" style={{ marginBottom: 0 }}>سرعة الرياح والطقس آمنان للإقلاع</label>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">اعتماد فحص الجاهزية</button>
        </form>
      </Modal>

      {/* Complete Mission Modal */}
      <Modal
        open={Boolean(completeTarget)}
        title={completeTarget ? `إكمال المسح الجوي — ${completeTarget.missionCode}` : ''}
        onClose={() => setCompleteTarget(null)}
      >
        <form onSubmit={handleCompleteSubmit}>
          <div className="field">
            <label>عدد الصور الجوية الملتقطة *</label>
            <input className="input" type="number" min={0} max={500} required value={completeForm.capturedImagesCount} onChange={(e) => setCompleteForm({ ...completeForm, capturedImagesCount: e.target.value })} />
          </div>
          <div className="field">
            <label>ملاحظات إكمال المهمة</label>
            <textarea className="textarea" value={completeForm.notes} onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })} />
          </div>
          <div className="field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              id="createAerialInsp"
              type="checkbox"
              checked={completeForm.createAerialInspection}
              onChange={(e) => setCompleteForm({ ...completeForm, createAerialInspection: e.target.checked })}
            />
            <label htmlFor="createAerialInsp" style={{ marginBottom: 0 }}>
              إنشاء سجل فحص جوي (`DRONE`) تلقائيًا في صفحة الفحوص لربطه بالحالات
            </label>
          </div>
          {completeForm.createAerialInspection && (
            <div className="field">
              <label>ملخص الملاحظة الجوية</label>
              <textarea className="textarea" value={completeForm.observationSummary} onChange={(e) => setCompleteForm({ ...completeForm, observationSummary: e.target.value })} />
            </div>
          )}
          <button type="submit" className="btn btn-primary">تأكيد إكمال المهمة</button>
        </form>
      </Modal>
    </div>
  );
};
