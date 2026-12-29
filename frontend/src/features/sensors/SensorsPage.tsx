import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  CloudRain,
  CloudSun,
  Cpu,
  Droplets,
  FlaskConical,
  Gauge,
  Plus,
  RefreshCw,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr } from '../../shared/components/StatusBadge';
import {
  FarmSummary,
  IrrigationGuidanceItem,
  SensorsOverview,
  ZoneRecord,
} from '../../types/domain';

const GUIDANCE_STYLE: Record<
  IrrigationGuidanceItem['status'],
  { bg: string; border: string; badge: string; label: string; color: string }
> = {
  OPTIMAL: {
    bg: '#F2FBF6',
    border: '#BFE6CE',
    badge: 'badge-success',
    label: 'نطاق مثالي',
    color: '#0F6A38',
  },
  IRRIGATE_RECOMMENDED: {
    bg: '#FFF8EB',
    border: '#F6D396',
    badge: 'badge-warning',
    label: 'يُوصى بالري',
    color: '#B45F06',
  },
  DELAY_RAIN: {
    bg: '#EFF7FD',
    border: '#B8DCF4',
    badge: 'badge-info',
    label: 'مراجعة مع توقع المطر',
    color: '#0B5D8A',
  },
  CHECK_REQUIRED: {
    bg: '#FEF2F2',
    border: '#F6BDBD',
    badge: 'badge-danger',
    label: 'تحقق ميداني مطلوب',
    color: '#B91C1C',
  },
};

const QUALITY_LABELS: Record<string, { label: string; cls: string }> = {
  VALID: { label: 'قراءة صالحة', cls: 'badge-success' },
  STALE: { label: 'قراءة قديمة', cls: 'badge-warning' },
  OUTLIER: { label: 'قراءة شاذة', cls: 'badge-danger' },
  UNVERIFIED: { label: 'غير متحققة', cls: 'badge-muted' },
  NO_DATA: { label: 'لا توجد قراءة', cls: 'badge-muted' },
};

export const SensorsPage: React.FC = () => {
  const { isAdmin, isOwner, isSupervisor } = useAuth();
  const canEdit = isAdmin || isOwner || isSupervisor;

  const [overview, setOverview] = useState<SensorsOverview | null>(null);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [readingOpen, setReadingOpen] = useState(false);
  const [readingForm, setReadingForm] = useState({
    deviceId: '',
    soilMoisturePct: '52',
    soilTempC: '24.5',
    soilPh: '6.6',
    soilEcUsCm: '1220',
    nitrogenPpm: '45',
    phosphorusPpm: '22',
    potassiumPpm: '160',
    airTempC: '26.0',
    airHumidityPct: '60',
    notes: '',
  });

  const [deviceOpen, setDeviceOpen] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    farmId: '',
    zoneId: '',
    deviceCode: '',
    name: '',
    modelName: 'DFRobot SEN0604/SEN0605 + ESP32',
    depthCm: '25',
  });

  const [weatherOpen, setWeatherOpen] = useState(false);
  const [weatherForm, setWeatherForm] = useState({
    farmId: '',
    recordType: 'OBSERVATION' as 'OBSERVATION' | 'FORECAST',
    tempC: '26.5',
    humidityPct: '59',
    windSpeedKmh: '12',
    rainProbPct: '15',
    rainMm: '0',
    conditionText: 'غائم جزئيًا — ملائم للري والطيران',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, fList, zList] = await Promise.all([
        api.get<SensorsOverview>('/sensors/overview'),
        api.get<FarmSummary[]>('/farms'),
        api.get<ZoneRecord[]>('/zones'),
      ]);
      setOverview(ov);
      setFarms(fList);
      setZones(zList);
      if (ov.devices.length > 0 && !readingForm.deviceId) {
        setReadingForm((prev) => ({ ...prev, deviceId: ov.devices[0].id }));
      }
      if (fList.length > 0 && !deviceForm.farmId) {
        const fId = fList[0].id;
        const firstZ = zList.find((z) => z.farmId === fId)?.id || '';
        setDeviceForm((prev) => ({ ...prev, farmId: fId, zoneId: firstZ }));
        setWeatherForm((prev) => ({ ...prev, farmId: fId }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات الحساسات والطقس.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddReading = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/device-readings', {
        deviceId: readingForm.deviceId,
        soilMoisturePct: Number(readingForm.soilMoisturePct),
        soilTempC: Number(readingForm.soilTempC),
        soilPh: Number(readingForm.soilPh),
        soilEcUsCm: Number(readingForm.soilEcUsCm),
        nitrogenPpm: readingForm.nitrogenPpm ? Number(readingForm.nitrogenPpm) : undefined,
        phosphorusPpm: readingForm.phosphorusPpm ? Number(readingForm.phosphorusPpm) : undefined,
        potassiumPpm: readingForm.potassiumPpm ? Number(readingForm.potassiumPpm) : undefined,
        airTempC: readingForm.airTempC ? Number(readingForm.airTempC) : undefined,
        airHumidityPct: readingForm.airHumidityPct ? Number(readingForm.airHumidityPct) : undefined,
        notes: readingForm.notes || undefined,
      });
      setSuccess('تم تسجيل قراءة حساس التربة وتحديث إرشاد الري (FAO 56) بنجاح.');
      setReadingOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ قراءة الحساس.');
    }
  };

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/sensors/devices', {
        farmId: deviceForm.farmId,
        zoneId: deviceForm.zoneId,
        deviceCode: deviceForm.deviceCode,
        name: deviceForm.name,
        modelName: deviceForm.modelName,
        depthCm: Number(deviceForm.depthCm),
      });
      setSuccess('تم تسجيل عقدة الحساس الميداني بنجاح.');
      setDeviceOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إضافة عقدة الحساس.');
    }
  };

  const handleAddWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/sensors/weather', {
        farmId: weatherForm.farmId,
        recordType: weatherForm.recordType,
        tempC: Number(weatherForm.tempC),
        humidityPct: Number(weatherForm.humidityPct),
        windSpeedKmh: Number(weatherForm.windSpeedKmh),
        rainProbPct: Number(weatherForm.rainProbPct),
        rainMm: Number(weatherForm.rainMm),
        conditionText: weatherForm.conditionText,
      });
      setSuccess('تم تحديث سجل الطقس ودمجه في حسابات إرشاد الري.');
      setWeatherOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ سجل الطقس.');
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Expressive Visual Hero Banner with Soil Sensor Diagram & Live Weather */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          background: 'linear-gradient(125deg, #0D3522 0%, #175C35 65%, #1E7443 100%)',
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
              <Cpu size={14} /> وحدة M08 · حساسات التربة RS485/ESP32 وإرشاد الري FAO 56
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
              مراقبة رطوبة التربة وخصائصها الكيميائية والطقس الزراعي
            </h2>
            <p style={{ fontSize: 13.5, color: 'rgba(234,244,238,0.86)', lineHeight: 1.7, marginBottom: 16 }}>
              تُجمع القراءات مع هوية الجهاز وعمق المجس وعلم الجودة وحداثة القياس لتوليد توصية ري مفسّرة دون تشغيل آلي للمضخات.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: '#FFE166', color: '#0F3220', fontWeight: 800 }}
                    onClick={() => setReadingOpen(true)}
                  >
                    <Plus size={16} /> تسجيل قراءة حساس
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: 'rgba(255,255,255,0.16)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.28)' }}
                    onClick={() => setDeviceOpen(true)}
                  >
                    <Cpu size={15} /> إضافة عقدة حساس
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: 'rgba(255,255,255,0.16)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.28)' }}
                    onClick={() => setWeatherOpen(true)}
                  >
                    <CloudSun size={15} /> تحديث الطقس
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#FFFFFF' }}
                onClick={loadAll}
              >
                <RefreshCw size={15} /> تحديث
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <img
              src="/images/soil-sensor-illustration.svg"
              alt="حساس التربة الذكي"
              style={{
                width: '100%',
                maxHeight: 195,
                objectFit: 'cover',
                borderRadius: 16,
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            />
          </div>
        </div>
      </div>

      {loading || !overview ? (
        <div className="card empty-state">جارٍ تحميل قراءات الحساسات والطقس من PostgreSQL...</div>
      ) : (
        <>
          {/* Live Telemetry Summary KPIs + Weather Widget */}
          <div className="kpi-grid" style={{ marginBottom: 18 }}>
            <div className="kpi-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kpi-label">متوسط رطوبة التربة</span>
                <Droplets size={20} color="#0B79B8" />
              </div>
              <div className="kpi-value" style={{ color: '#0B5D8A' }}>
                {overview.summary.avgSoilMoisturePct !== null ? `${overview.summary.avgSoilMoisturePct}%` : '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>النطاق المثالي للحمضيات: 45% – 68%</div>
            </div>

            <div className="kpi-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kpi-label">متوسط حموضة التربة (pH)</span>
                <FlaskConical size={20} color="#1B8244" />
              </div>
              <div className="kpi-value" style={{ color: '#0F6A38' }}>
                {overview.summary.avgSoilPh !== null ? overview.summary.avgSoilPh : '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>النطاق المثالي للّيمون: 6.0 – 7.0</div>
            </div>

            <div className="kpi-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kpi-label">عقد الحساسات المتصلة</span>
                <Cpu size={20} color="#1B8244" />
              </div>
              <div className="kpi-value">
                {overview.summary.onlineDevices} / {overview.summary.totalDevices}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                قطاعات تتطلب تحققًا: <strong>{overview.summary.zonesNeedingCheck}</strong>
              </div>
            </div>

            <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #F0F9FF, #FFFFFF)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="kpi-label">رصد الطقس الحالي</span>
                <CloudSun size={20} color="#D97706" />
              </div>
              {overview.currentWeather ? (
                <>
                  <div className="kpi-value" style={{ color: '#142F20' }}>
                    {overview.currentWeather.tempC}°C
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span>رطوبة {overview.currentWeather.humidityPct}%</span>
                    <span>• رياح {overview.currentWeather.windSpeedKmh ?? '—'} كم/س</span>
                    <span>• مطر {overview.currentWeather.rainProbPct ?? 0}%</span>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>لا يوجد رصد جوي مسجّل</div>
              )}
            </div>
          </div>

          {/* FAO 56 Irrigation Guidance Per Sector (FR-33 & FR-41) */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Droplets size={19} color="#0B79B8" />
                  إرشاد الري المفسّر لكل قطاع زراعي (منهجية FAO 56 — FR-33)
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                  توصيات مبنية على حداثة قياس التربة وتوقّع الأمطار — لا يوجد تشغيل آلي للمضخات
                </div>
              </div>
              {overview.forecasts.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {overview.forecasts.map((f) => (
                    <span key={f.id} className="badge badge-info">
                      <CloudRain size={12} /> {f.tempC}°C · مطر {f.rainProbPct}% ({f.rainMm} ملم)
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
              {overview.irrigationGuidance.map((g) => {
                const st = GUIDANCE_STYLE[g.status];
                const q = QUALITY_LABELS[g.qualityFlag] || QUALITY_LABELS.VALID;
                return (
                  <div
                    key={g.zoneId}
                    style={{
                      background: st.bg,
                      border: `1px solid ${st.border}`,
                      borderRadius: 16,
                      padding: 16,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16, color: '#142F20' }}>
                          {g.zoneCode} — {g.zoneName}
                        </div>
                        <div style={{ fontSize: 12, color: st.color, fontWeight: 700, marginTop: 2 }}>
                          {g.actionTitle}
                        </div>
                      </div>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                    </div>

                    {/* Visual Moisture Bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span>رطوبة منطقة الجذور</span>
                        <strong>{g.soilMoisturePct !== null ? `${g.soilMoisturePct}%` : '—'}</strong>
                      </div>
                      <div style={{ height: 9, borderRadius: 999, background: 'rgba(20,47,32,0.1)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(0, g.soilMoisturePct ?? 0))}%`,
                            height: '100%',
                            background:
                              (g.soilMoisturePct ?? 0) < 42
                                ? '#E88718'
                                : (g.soilMoisturePct ?? 0) > 72
                                ? '#D9383A'
                                : '#1B8244',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12, color: '#2E4739' }}>
                      <span><FlaskConical size={12} style={{ verticalAlign: 'middle' }} /> pH: <strong>{g.soilPh ?? '—'}</strong></span>
                      <span><Thermometer size={12} style={{ verticalAlign: 'middle' }} /> حرارة: <strong>{g.soilTempC ?? '—'}°C</strong></span>
                      <span><Zap size={12} style={{ verticalAlign: 'middle' }} /> EC: <strong>{g.soilEcUsCm ?? '—'} µS/cm</strong></span>
                    </div>

                    <p style={{ fontSize: 12.5, color: '#2E4739', lineHeight: 1.6 }}>{g.reason}</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6, borderTop: '1px dashed rgba(20,47,32,0.12)' }}>
                      <span className={`badge ${q.cls}`}>
                        {q.label} {g.freshnessHours !== null ? `· منذ ${g.freshnessHours} س` : ''}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/zones/${g.zoneId}`} className="btn btn-secondary btn-sm">
                          تحليل القطعة
                        </Link>
                        {g.needsVerificationTask && (isSupervisor || isAdmin) && (
                          <Link
                            to={`/inspections?zoneId=${g.zoneId}&symptom=${encodeURIComponent('ذبول وجفاف أطراف الأغصان')}`}
                            className="btn btn-primary btn-sm"
                          >
                            فتح تحقق ميداني
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sensor Devices Inventory (FR-27) */}
          <div className="card">
            <div className="card-header">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Gauge size={19} color="#1B8244" />
                عقد الحساسات الميدانية المثبّتة ({overview.devices.length})
              </div>
              <span className="badge badge-muted">بروتوكول RS485 / Modbus · معايَرة موثّقة</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {overview.devices.map((dev) => {
                const lr = dev.latestReading;
                return (
                  <div
                    key={dev.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 14,
                      padding: 15,
                      background: '#FAFDFB',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div>
                        <strong style={{ fontSize: 14.5 }}>{dev.deviceCode}</strong>
                        <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{dev.name}</div>
                      </div>
                      <span className={`badge ${dev.status === 'ONLINE' ? 'badge-success' : 'badge-warning'}`}>
                        {dev.status === 'ONLINE' ? 'متصل' : dev.status}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#435B4E', marginBottom: 10, flexWrap: 'wrap' }}>
                      <span>القطاع: <strong>{dev.zone.code}</strong></span>
                      <span>العمق: <strong>{dev.depthCm ?? 25} سم</strong></span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <BatteryCharging size={13} color="#1B8244" /> {dev.batteryPct ?? 90}%
                      </span>
                    </div>

                    {lr ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, background: '#FFFFFF', padding: 10, borderRadius: 10, border: '1px solid #E3EEE8', fontSize: 12 }}>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>رطوبة</div>
                          <strong>{lr.soilMoisturePct ?? '—'}%</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>pH</div>
                          <strong>{lr.soilPh ?? '—'}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>EC</div>
                          <strong>{lr.soilEcUsCm ?? '—'}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>N (ppm)</div>
                          <strong>{lr.nitrogenPpm ?? '—'}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>P (ppm)</div>
                          <strong>{lr.phosphorusPpm ?? '—'}</strong>
                        </div>
                        <div>
                          <div style={{ color: 'var(--muted)', fontSize: 11 }}>K (ppm)</div>
                          <strong>{lr.potassiumPpm ?? '—'}</strong>
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>لم تُسجَّل قراءة لهذا الجهاز بعد.</div>
                    )}

                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>
                      الموديل: {dev.modelName || '—'} · القراءات المسجّلة: {dev._count?.readings ?? 0}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Historical Readings Table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={18} color="#1B8244" />
                سجل قراءات التربة الأخيرة ({overview.readings.length})
              </div>
              <span className="badge badge-info">قراءات NPK استرشادية وتُراجع مخبريًا عند الحاجة</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الجهاز / القطاع</th>
                    <th>الرطوبة %</th>
                    <th>الحرارة °C</th>
                    <th>pH</th>
                    <th>EC (µS/cm)</th>
                    <th>N / P / K (ppm)</th>
                    <th>علم الجودة</th>
                    <th>وقت القياس</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.readings.map((r) => {
                    const q = QUALITY_LABELS[r.qualityFlag] || QUALITY_LABELS.VALID;
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.device?.deviceCode}</strong>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.zone?.code}</div>
                        </td>
                        <td><strong>{r.soilMoisturePct ?? '—'}%</strong></td>
                        <td>{r.soilTempC ?? '—'}°C</td>
                        <td>{r.soilPh ?? '—'}</td>
                        <td>{r.soilEcUsCm ?? '—'}</td>
                        <td dir="ltr" style={{ textAlign: 'right' }}>
                          {r.nitrogenPpm ?? '—'} / {r.phosphorusPpm ?? '—'} / {r.potassiumPpm ?? '—'}
                        </td>
                        <td><span className={`badge ${q.cls}`}>{q.label}</span></td>
                        <td>{formatDateAr(r.measuredAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Record Reading Modal */}
      <Modal open={readingOpen} title="تسجيل / استقبال قراءة حساس تربة (POST /device-readings)" onClose={() => setReadingOpen(false)}>
        <form onSubmit={handleAddReading}>
          <div className="field">
            <label>عقدة الحساس *</label>
            <select
              className="select"
              required
              value={readingForm.deviceId}
              onChange={(e) => setReadingForm({ ...readingForm, deviceId: e.target.value })}
            >
              {overview?.devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.deviceCode} — {d.zone.code} ({d.farm.name})
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>رطوبة التربة (%) *</label>
              <input className="input" type="number" step="0.1" required value={readingForm.soilMoisturePct} onChange={(e) => setReadingForm({ ...readingForm, soilMoisturePct: e.target.value })} />
            </div>
            <div className="field">
              <label>درجة حرارة التربة (°C)</label>
              <input className="input" type="number" step="0.1" value={readingForm.soilTempC} onChange={(e) => setReadingForm({ ...readingForm, soilTempC: e.target.value })} />
            </div>
            <div className="field">
              <label>درجة الحموضة (pH)</label>
              <input className="input" type="number" step="0.1" value={readingForm.soilPh} onChange={(e) => setReadingForm({ ...readingForm, soilPh: e.target.value })} />
            </div>
            <div className="field">
              <label>التوصيل الكهربائي EC (µS/cm)</label>
              <input className="input" type="number" value={readingForm.soilEcUsCm} onChange={(e) => setReadingForm({ ...readingForm, soilEcUsCm: e.target.value })} />
            </div>
          </div>
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="field">
              <label>النيتروجين N</label>
              <input className="input" type="number" value={readingForm.nitrogenPpm} onChange={(e) => setReadingForm({ ...readingForm, nitrogenPpm: e.target.value })} />
            </div>
            <div className="field">
              <label>الفوسفور P</label>
              <input className="input" type="number" value={readingForm.phosphorusPpm} onChange={(e) => setReadingForm({ ...readingForm, phosphorusPpm: e.target.value })} />
            </div>
            <div className="field">
              <label>البوتاسيوم K</label>
              <input className="input" type="number" value={readingForm.potassiumPpm} onChange={(e) => setReadingForm({ ...readingForm, potassiumPpm: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>ملاحظة ميدانية</label>
            <input className="input" placeholder="مثل: بعد دورة الري الصباحية..." value={readingForm.notes} onChange={(e) => setReadingForm({ ...readingForm, notes: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ القراءة وتحديث إرشاد الري</button>
        </form>
      </Modal>

      {/* Add Sensor Device Modal */}
      <Modal open={deviceOpen} title="تسجيل عقدة حساس جديدة (FR-27)" onClose={() => setDeviceOpen(false)}>
        <form onSubmit={handleAddDevice}>
          <div className="form-grid">
            <div className="field">
              <label>المزرعة *</label>
              <select
                className="select"
                required
                value={deviceForm.farmId}
                onChange={(e) => {
                  const fId = e.target.value;
                  const firstZ = zones.find((z) => z.farmId === fId)?.id || '';
                  setDeviceForm({ ...deviceForm, farmId: fId, zoneId: firstZ });
                }}
              >
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>القطاع *</label>
              <select className="select" required value={deviceForm.zoneId} onChange={(e) => setDeviceForm({ ...deviceForm, zoneId: e.target.value })}>
                {zones.filter((z) => z.farmId === deviceForm.farmId).map((z) => (
                  <option key={z.id} value={z.id}>{z.code} — {z.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>رمز الجهاز (مثل SNS-SQ07-02) *</label>
              <input className="input" required value={deviceForm.deviceCode} onChange={(e) => setDeviceForm({ ...deviceForm, deviceCode: e.target.value })} />
            </div>
            <div className="field">
              <label>عمق المجس (سم)</label>
              <input className="input" type="number" value={deviceForm.depthCm} onChange={(e) => setDeviceForm({ ...deviceForm, depthCm: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>اسم العقدة *</label>
            <input className="input" required value={deviceForm.name} onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ الجهاز</button>
        </form>
      </Modal>

      {/* Weather Update Modal */}
      <Modal open={weatherOpen} title="تحديث رصد أو توقع الطقس (FR-18)" onClose={() => setWeatherOpen(false)}>
        <form onSubmit={handleAddWeather}>
          <div className="form-grid">
            <div className="field">
              <label>المزرعة *</label>
              <select className="select" required value={weatherForm.farmId} onChange={(e) => setWeatherForm({ ...weatherForm, farmId: e.target.value })}>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>نوع السجل</label>
              <select className="select" value={weatherForm.recordType} onChange={(e) => setWeatherForm({ ...weatherForm, recordType: e.target.value as any })}>
                <option value="OBSERVATION">رصد فعلي حالي</option>
                <option value="FORECAST">توقّع جوي قادم</option>
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>الحرارة (°C) *</label>
              <input className="input" type="number" step="0.5" required value={weatherForm.tempC} onChange={(e) => setWeatherForm({ ...weatherForm, tempC: e.target.value })} />
            </div>
            <div className="field">
              <label>الرطوبة النسبية (%) *</label>
              <input className="input" type="number" required value={weatherForm.humidityPct} onChange={(e) => setWeatherForm({ ...weatherForm, humidityPct: e.target.value })} />
            </div>
            <div className="field">
              <label>سرعة الرياح (كم/س)</label>
              <input className="input" type="number" step="0.5" value={weatherForm.windSpeedKmh} onChange={(e) => setWeatherForm({ ...weatherForm, windSpeedKmh: e.target.value })} />
            </div>
            <div className="field">
              <label>احتمال الأمطار (%)</label>
              <input className="input" type="number" value={weatherForm.rainProbPct} onChange={(e) => setWeatherForm({ ...weatherForm, rainProbPct: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>وصف الحالة الجوية *</label>
            <input className="input" required value={weatherForm.conditionText} onChange={(e) => setWeatherForm({ ...weatherForm, conditionText: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ سجل الطقس</button>
        </form>
      </Modal>
    </div>
  );
};
