import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Bot,
  Calendar,
  ChevronLeft,
  ClipboardPlus,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  MapPin,
  Radar,
  RefreshCw,
  Sparkles,
  Trees,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import {
  DiseaseLightbox,
  FarmHealthAreaChart,
  RadialRing,
  TreeDonutChart,
} from '../../shared/components/Charts';
import {
  formatDateAr,
  PriorityBadge,
} from '../../shared/components/StatusBadge';
import {
  DashboardSummary,
  FarmSummary,
  matchDiseaseImage,
  SymptomGuideItem,
} from '../../types/domain';

function healthWord(score: number): string {
  if (score >= 90) return 'ممتازة';
  if (score >= 78) return 'جيدة جدًا';
  if (score >= 60) return 'جيدة';
  return 'تحتاج متابعة';
}

export const DashboardPage: React.FC = () => {
  const { isAdmin, isSupervisor } = useAuth();
  const navigate = useNavigate();

  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [donutMode, setDonutMode] = useState<'health' | 'age'>('health');
  const [lightboxItem, setLightboxItem] = useState<SymptomGuideItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (farmId = selectedFarmId) => {
    setLoading(true);
    setError('');
    try {
      const [farmList, dash] = await Promise.all([
        api.get<FarmSummary[]>('/farms'),
        api.get<DashboardSummary>(
          farmId
            ? `/dashboard/summary?farmId=${encodeURIComponent(farmId)}`
            : '/dashboard/summary',
        ),
      ]);
      setFarms(farmList);
      setSummary(dash);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات لوحة التحكم.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFarmChange = (value: string) => {
    setSelectedFarmId(value);
    loadData(value);
  };

  const activeFarm = farms.find((f) => f.id === selectedFarmId) || (farms.length === 1 ? farms[0] : null);
  const m = summary?.metrics;

  const healthSlices = summary
    ? [
        { label: 'أشجار سليمة', value: summary.healthDistribution.HEALTHY, color: '#1B8244' },
        { label: 'تحتاج انتباهًا', value: summary.healthDistribution.ATTENTION, color: '#78B833' },
        { label: 'حالة تحذير', value: summary.healthDistribution.WARNING, color: '#E88718' },
        { label: 'حالة حرجة', value: summary.healthDistribution.CRITICAL, color: '#D9383A' },
      ]
    : [];

  const ageSlices = summary
    ? [
        { label: 'أشجار يافعة (0-3 سنوات)', value: summary.ageDistribution.young, color: '#F4C430' },
        { label: 'أشجار متوسطة (4-7 سنوات)', value: summary.ageDistribution.medium, color: '#65A832' },
        { label: 'أشجار كبيرة (+7 سنوات)', value: summary.ageDistribution.mature, color: '#0F6A38' },
      ]
    : [];

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      {/* ====================================================================
          1. HERO ORCHARD BANNER + FLOATING KPI STRIP (Matches Web 1920-7!)
         ==================================================================== */}
      <section className="orchard-hero">
        <div className="orchard-hero-bg" />
        <div className="orchard-hero-scrim" />

        <div className="orchard-hero-inner">
          <div className="hero-top-row">
            <div>
              <h1 className="hero-farm-title">
                {activeFarm ? activeFarm.name : `جميع المزارع المخوّلة (${farms.length})`}
              </h1>
              <div className="hero-farm-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={15} color="#FFE166" />
                  {activeFarm ? activeFarm.location : 'اليمن — الحديدة · منظومة متابعة مزارع الليمون'}
                </span>
                {activeFarm?.irrigationSystem && (
                  <span>• {activeFarm.irrigationSystem}</span>
                )}
                {isAdmin && m?.totalRegisteredUsers !== null && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    • <Users size={14} /> {m?.totalRegisteredUsers} مستخدمًا مسجلًا
                  </span>
                )}
              </div>
            </div>

            <div className="hero-controls">
              <select
                className="glass-select"
                value={selectedFarmId}
                onChange={(e) => handleFarmChange(e.target.value)}
                aria-label="تصفية حسب المزرعة"
              >
                <option value="">جميع المزارع المخوّلة ({farms.length})</option>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>

              <span className="glass-pill">
                <Calendar size={14} />
                {new Date().toLocaleDateString('ar-YE', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>

              <button
                type="button"
                className="glass-pill"
                style={{ cursor: 'pointer' }}
                onClick={() => loadData()}
              >
                <RefreshCw size={14} />
                آخر تحديث: {summary ? new Date(summary.generatedAt).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }) : 'الآن'}
              </button>
            </div>
          </div>

          {/* Floating KPI Cards */}
          {loading && !summary ? (
            <div className="card empty-state" style={{ marginBottom: 0 }}>
              جارٍ احتساب المؤشرات الحية من قاعدة بيانات PostgreSQL...
            </div>
          ) : (
            m && (
              <div className="hero-kpi-row">
                {/* Circular Overall Health Card */}
                <div className="hero-health-card">
                  <RadialRing
                    value={m.overallHealthPercent}
                    size={96}
                    strokeWidth={9}
                    label="الصحة العامة"
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#142F20' }}>
                      حالة البستان: {healthWord(m.overallHealthPercent)}
                    </div>
                    <div style={{ fontSize: 12, color: '#6C8076', marginTop: 3 }}>
                      محسوبة مباشرة من حالة <strong>{m.totalTrees}</strong> شجرة ليمون في قاعدة البيانات
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 10px',
                        borderRadius: 999,
                        background: '#E5F6EC',
                        color: '#0F6A38',
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}
                    >
                      <Sparkles size={12} /> تغطية الفحص {m.inspectionCoveragePercent}%
                    </div>
                  </div>
                </div>

                {/* Trees KPI */}
                <div className="hero-stat-card">
                  <div className="hero-stat-head">
                    <span>أشجار الليمون</span>
                    <span className="stat-icon-circle" style={{ background: '#E6F5EC', color: '#1B8244' }}>
                      <Trees size={18} />
                    </span>
                  </div>
                  <div className="hero-stat-value">{m.totalTrees}</div>
                  <div className="hero-stat-sub">
                    تم فحص {m.inspectedTreesCount} شجرة · {m.totalZones} مناطق
                  </div>
                </div>

                {/* Live Soil Moisture KPI (Web 1920-7!) */}
                <Link to="/sensors" className="hero-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="hero-stat-head">
                    <span>رطوبة التربة</span>
                    <span className="stat-icon-circle" style={{ background: '#E4F3FA', color: '#0B79B8' }}>
                      <Droplets size={18} />
                    </span>
                  </div>
                  <div className="hero-stat-value" style={{ color: '#0B5D8A' }}>
                    {summary?.soilAndWeather?.avgSoilMoisturePct != null
                      ? `${summary.soilAndWeather.avgSoilMoisturePct}%`
                      : '—'}
                  </div>
                  <div className="hero-stat-sub">
                    pH: <strong>{summary?.soilAndWeather?.avgSoilPh ?? '—'}</strong> · حساسات متصلة:{' '}
                    {summary?.soilAndWeather?.onlineSensorsCount ?? 0}/{summary?.soilAndWeather?.totalSensorsCount ?? 0}
                  </div>
                </Link>

                {/* Live Weather & Drone Readiness KPI (Web 1920-7!) */}
                <Link to="/drones" className="hero-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="hero-stat-head">
                    <span>الطقس والدرون</span>
                    <span className="stat-icon-circle" style={{ background: '#FEF3E2', color: '#D97706' }}>
                      <CloudSun size={18} />
                    </span>
                  </div>
                  <div className="hero-stat-value">
                    {summary?.soilAndWeather?.currentWeather
                      ? `${summary.soilAndWeather.currentWeather.tempC}°C`
                      : '—'}
                  </div>
                  <div className="hero-stat-sub">
                    {summary?.soilAndWeather?.currentWeather?.conditionText.slice(0, 26) || 'رصد جوي'} ·{' '}
                    <strong>{summary?.soilAndWeather?.completedDroneMissions ?? 0}</strong> مسح مكتمل
                  </div>
                </Link>

                {/* Unread Alerts & Cases KPI */}
                <Link to="/reports" className="hero-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="hero-stat-head">
                    <span>التنبيهات والحالات</span>
                    <span className="stat-icon-circle" style={{ background: '#FDEAEA', color: '#D9383A' }}>
                      <Bell size={18} />
                    </span>
                  </div>
                  <div className="hero-stat-value" style={{ color: m.unreadAlertsCount > 0 ? '#D9383A' : '#0F6A38' }}>
                    {m.unreadAlertsCount}
                  </div>
                  <div className="hero-stat-sub">
                    حالات مفتوحة: <strong>{m.openCasesCount}</strong> · مغلقة: {m.closedCasesCount}
                  </div>
                </Link>
              </div>
            )
          )}
        </div>
      </section>

      {/* ====================================================================
          2. QUICK ACTIONS BAR (Exact Web 1920-7 Functional Shortcuts!)
         ==================================================================== */}
      <div className="quick-actions-grid">
        <Link to="/drones" className="quick-action-card">
          <div className="quick-action-left">
            <div className="quick-action-icon">
              <Radar size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>فحص بالطائرة (مهام الدرون)</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                فحص جاهزية الإقلاع وبدء المسح الجوي ({summary?.soilAndWeather?.totalDroneMissions ?? 0} مهام)
              </div>
            </div>
          </div>
          <ChevronLeft size={18} color="#6C8076" />
        </Link>

        <Link to="/sensors" className="quick-action-card">
          <div className="quick-action-left">
            <div className="quick-action-icon" style={{ background: '#E4F3FA', color: '#0B5D8A' }}>
              <Droplets size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>حساسات التربة وإرشاد الري</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                قراءات الرطوبة وpH وEC وNPK ومنهجية FAO 56
              </div>
            </div>
          </div>
          <ChevronLeft size={18} color="#6C8076" />
        </Link>

        <Link to="/assistant" className="quick-action-card">
          <div className="quick-action-left">
            <div className="quick-action-icon" style={{ background: '#FEF3E2', color: '#B45F06' }}>
              <Bot size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>المساعد الزراعي وقاعدة المعرفة</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                استشارة عربية موثّقة بالمراجع وسياق مزرعتك فقط
              </div>
            </div>
          </div>
          <ChevronLeft size={18} color="#6C8076" />
        </Link>
      </div>

      {summary && (
        <>
          {/* ====================================================================
              3. MIDDLE ROW: SECTORS RING CARDS + 7-DAY HEALTH TREND (Web 1920-7)
             ==================================================================== */}
          <div className="dashboard-mid-grid">
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div className="card-title">حالة القطاعات والمناطق الزراعية</div>
                <Link to="/zones" className="btn btn-secondary btn-sm">
                  خريطة وتحليل القطاعات <ArrowLeft size={14} />
                </Link>
              </div>

              {summary.zonesBreakdown.length === 0 ? (
                <div className="empty-state">لا توجد مناطق زراعية مسجلة ضمن هذا النطاق.</div>
              ) : (
                <div className="sectors-grid">
                  {summary.zonesBreakdown.map((z) => (
                    <div key={z.id} className="sector-card">
                      <div style={{ fontWeight: 800, fontSize: 15, color: '#142F20' }}>
                        {z.code}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: -4 }}>
                        {z.name}
                      </div>

                      <RadialRing
                        value={z.healthScorePercent}
                        size={86}
                        strokeWidth={8}
                        label={healthWord(z.healthScorePercent)}
                      />

                      <div className="sector-stats-line">
                        <span>{z.treesCount} شجرة</span>
                        <span>
                          رطوبة {z.latestSoilMoisturePct != null ? `${z.latestSoilMoisturePct}%` : '—'}
                        </span>
                      </div>

                      <div style={{ fontSize: 11.5, color: z.openCasesCount > 0 ? '#B45F06' : '#0F6A38', fontWeight: 700 }}>
                        {z.openCasesCount > 0 ? `${z.openCasesCount} حالات مفتوحة` : 'لا توجد حالات مفتوحة'}
                      </div>

                      <Link
                        to={`/zones/${z.id}`}
                        className="btn btn-secondary btn-sm"
                        style={{ width: '100%', marginTop: 2 }}
                      >
                        عرض التفاصيل <ArrowLeft size={13} />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div className="card-title">صحة المزرعة ونشاط المتابعة خلال 7 أيام</div>
                <span className="badge badge-success">بيانات حية</span>
              </div>
              <FarmHealthAreaChart data={summary.sevenDayTrend} />
            </div>
          </div>

          {/* ====================================================================
              4. BOTTOM 3-COLUMN ROW: DONUT + TOP OBSERVATIONS + RECENT ALERTS
             ==================================================================== */}
          <div className="dashboard-bottom-grid">
            {/* Donut Distribution Card */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div className="card-title">توزيع أشجار الليمون</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${donutMode === 'health' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDonutMode('health')}
                  >
                    الصحة
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${donutMode === 'age' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDonutMode('age')}
                  >
                    العمر
                  </button>
                </div>
              </div>

              <TreeDonutChart
                slices={donutMode === 'health' ? healthSlices : ageSlices}
                centerValue={summary.metrics.totalTrees}
                centerLabel="إجمالي الأشجار"
              />
            </div>

            {/* Latest Field Observations (With Expressive Disease Thumbnails!) */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div className="card-title">أبرز الملاحظات الميدانية</div>
                <Link to="/inspections" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}>
                  عرض الكل ←
                </Link>
              </div>

              {summary.recentObservations.length === 0 ? (
                <div className="empty-state">لم تُسجَّل ملاحظات ميدانية بعد.</div>
              ) : (
                summary.recentObservations.slice(0, 4).map((obs) => {
                  const thumb = matchDiseaseImage(obs.observationText, obs.symptoms);
                  return (
                    <div key={obs.id} className="feed-item">
                      <img
                        src={thumb}
                        alt="صورة العَرَض"
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          objectFit: 'cover',
                          flexShrink: 0,
                          border: '1px solid #DCE7E1',
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {obs.observationText}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {obs.tree?.treeCode || obs.zone.code} · {obs.inspector.fullName}
                        </div>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                        {new Date(obs.capturedAt).toLocaleDateString('ar-YE', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Recent Alerts Feed */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div className="card-title">التنبيهات الأخيرة</div>
                <Link to="/reports" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}>
                  عرض جميع التنبيهات ←
                </Link>
              </div>

              {summary.recentAlerts.length === 0 ? (
                <div className="empty-state">لا توجد تنبيهات حالية.</div>
              ) : (
                summary.recentAlerts.slice(0, 4).map((a) => {
                  const isHigh = a.priority === 'HIGH' || a.priority === 'CRITICAL';
                  return (
                    <div key={a.id} className="feed-item">
                      <div
                        className="feed-icon-circle"
                        style={{
                          background: isHigh ? '#FDEAEA' : '#FEF3E2',
                          color: isHigh ? '#D9383A' : '#D97706',
                        }}
                      >
                        <AlertTriangle size={16} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{a.title}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {a.farm.name} · {a.status === 'UNREAD' ? 'غير مقروء' : 'تم الاطلاع'}
                        </div>
                      </div>
                      <PriorityBadge priority={a.priority} />
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ====================================================================
              4.5 SPATIAL CLUSTERING (FR-40) & FIELD PRIORITY QUEUE (FR-36)
             ==================================================================== */}
          {((summary.spatialClusters && summary.spatialClusters.length > 0) ||
            (summary.inspectionPriorities && summary.inspectionPriorities.length > 0)) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 18 }}>
              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-header">
                  <div className="card-title">
                    <Compass size={18} color="#B45F06" />
                    مؤشر التجمع المكاني للحالات (FR-40)
                  </div>
                  <span className="badge badge-warning">لتوجيه الفحص دون جزم بالانتشار</span>
                </div>
                {(summary.spatialClusters || []).map((cl) => (
                  <div key={cl.zoneId} className="feed-item" style={{ alignItems: 'center' }}>
                    <span
                      className={`badge ${
                        cl.clusterLevel === 'HIGH'
                          ? 'badge-danger'
                          : cl.clusterLevel === 'MEDIUM'
                          ? 'badge-warning'
                          : 'badge-info'
                      }`}
                    >
                      {cl.zoneCode}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{cl.zoneName}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {cl.openCasesCount} حالات مفتوحة · صحة القطاع {cl.healthScorePercent}%
                        {cl.soilMoisturePct != null ? ` · رطوبة ${cl.soilMoisturePct}%` : ''}
                      </div>
                    </div>
                    <Link to={`/zones/${cl.zoneId}`} className="btn btn-secondary btn-sm">
                      فتح الخريطة
                    </Link>
                  </div>
                ))}
              </div>

              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-header">
                  <div className="card-title">
                    <Trees size={18} color="#0F6A38" />
                    أولويات نقاط الفحص الميداني المقترحة (FR-36)
                  </div>
                  <span className="badge badge-info">تحديث تلقائي</span>
                </div>
                {(summary.inspectionPriorities || []).map((pr) => (
                  <div key={pr.treeId} className="feed-item" style={{ alignItems: 'center' }}>
                    <span
                      className={`badge ${
                        pr.healthStatus === 'CRITICAL'
                          ? 'badge-danger'
                          : pr.healthStatus === 'WARNING'
                          ? 'badge-warning'
                          : 'badge-info'
                      }`}
                    >
                      {pr.treeCode}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {pr.zoneCode} · {pr.reason}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {pr.farmName} · حالات مرتبطة: {pr.casesCount}
                      </div>
                    </div>
                    <Link to={`/inspections?zoneId=${pr.zoneId}`} className="btn btn-primary btn-sm">
                      فحص
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ====================================================================
              5. VISUAL CITRUS DISEASE ATLAS RIGHT ON THE DASHBOARD!
             ==================================================================== */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">
                  <Eye size={19} color="#1B8244" />
                  الأطلس البصري لأمراض وأعراض أشجار الليمون (انقر على أي صورة للمعاينة المكبّرة)
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                  دليل ميداني معبّر يربط كل مرض بصورته الواقعية، أسبابه، ونقطة التحقق الميداني مع عدّاد الرصد الحي من مزارعك
                </div>
              </div>
              <Link to="/inspections" className="btn btn-primary btn-sm">
                <ClipboardPlus size={15} /> تسجيل ملاحظة ميدانية
              </Link>
            </div>

            <div className="disease-atlas-grid">
              {summary.diseaseAtlas.map((item) => (
                <div
                  key={item.code}
                  className="disease-card"
                  onClick={() => setLightboxItem(item)}
                >
                  <div className="disease-card-img-wrap">
                    <img src={item.imageUrl} alt={item.label} />
                    <div className="disease-card-overlay-badge">
                      <PriorityBadge priority={item.severityLevel} />
                    </div>
                    <div className="disease-card-count">
                      مرصود: {item.observedCount ?? 0}
                    </div>
                  </div>
                  <div className="disease-card-body">
                    <div className="disease-card-title">{item.label}</div>
                    <div style={{ fontSize: 11, color: '#0E8B69', fontWeight: 700 }} dir="ltr">
                      {item.scientificName}
                    </div>
                    <div className="disease-card-sub">
                      {item.fieldCheckHint.slice(0, 78)}...
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Latest Cases Summary Table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">أحدث الحالات الزراعية ومهام المتابعة (مباشرة من PostgreSQL)</div>
              <Link to="/cases" className="btn btn-secondary btn-sm">
                إدارة جميع الحالات <ArrowLeft size={14} />
              </Link>
            </div>
            {summary.recentCases.length === 0 ? (
              <div className="empty-state">لا توجد حالات مسجلة ضمن هذا النطاق بعد.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>الحالة والملاحظة</th>
                      <th>الشجرة / المربع</th>
                      <th>الأولوية</th>
                      <th>حالة المتابعة</th>
                      <th>المهام / المراجعات</th>
                      <th>التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentCases.slice(0, 6).map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={matchDiseaseImage(
                                `${c.title} ${c.inspection?.observationText || ''}`,
                                c.inspection?.symptoms || [],
                              )}
                              alt={c.title}
                              style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                            />
                            <div>
                              <strong>{c.caseCode}</strong> — {c.title}
                              {c.inspection && (
                                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                  {c.inspection.observationText.slice(0, 75)}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{c.tree?.treeCode || 'المنطقة'}</strong>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                            {c.zone.code} · {c.farm.name}
                          </div>
                        </td>
                        <td><PriorityBadge priority={c.priority} /></td>
                        <td>
                          <span className={`badge ${c.followUpStatus === 'CLOSED' ? 'badge-success' : 'badge-warning'}`}>
                            {c.followUpStatus === 'CLOSED' ? 'مغلقة (سجل محفوظ)' : 'نشطة / قيد المتابعة'}
                          </span>
                        </td>
                        <td>{c.tasks.length} مهمة · {c.followUps.length} مراجعة</td>
                        <td style={{ fontSize: 12, color: 'var(--muted)' }}>{formatDateAr(c.openedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <DiseaseLightbox
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
        onUseSymptom={
          isSupervisor || isAdmin
            ? (item) => navigate(`/inspections?symptom=${encodeURIComponent(item.label)}`)
            : undefined
        }
      />
    </div>
  );
};
