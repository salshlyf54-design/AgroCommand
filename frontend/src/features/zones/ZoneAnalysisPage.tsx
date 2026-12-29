import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardPlus,
  Download,
  Droplets,
  FlaskConical,
  Plus,
  Radar,
  ShieldCheck,
  Thermometer,
  Trees,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { DiseaseLightbox, RadialRing } from '../../shared/components/Charts';
import {
  CaseStatusBadge,
  formatDateAr,
  formatDateOnlyAr,
  HealthBadge,
  PriorityBadge,
} from '../../shared/components/StatusBadge';
import {
  HealthStatus,
  matchDiseaseImage,
  SymptomGuideItem,
  ZoneRecord,
} from '../../types/domain';

const TREE_PIN_POSITIONS = [
  { top: '24%', left: '28%' },
  { top: '42%', left: '62%' },
  { top: '66%', left: '36%' },
  { top: '54%', left: '74%' },
  { top: '30%', left: '78%' },
  { top: '72%', left: '60%' },
  { top: '35%', left: '46%' },
  { top: '60%', left: '22%' },
];

const HEALTH_PIN_COLOR: Record<HealthStatus, string> = {
  HEALTHY: '#1B8244',
  ATTENTION: '#78B833',
  WARNING: '#E88718',
  CRITICAL: '#D9383A',
};

const HEALTH_WEIGHT: Record<HealthStatus, number> = {
  HEALTHY: 100,
  ATTENTION: 76,
  WARNING: 52,
  CRITICAL: 22,
};

export const ZoneAnalysisPage: React.FC = () => {
  const { zoneId } = useParams<{ zoneId?: string }>();
  const navigate = useNavigate();
  const { isSupervisor, isAdmin, isOwner } = useAuth();

  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(zoneId || '');
  const [zoneDetail, setZoneDetail] = useState<any | null>(null);
  const [catalog, setCatalog] = useState<SymptomGuideItem[]>([]);
  const [mapMode, setMapMode] = useState<'health' | 'original'>('health');
  const [selectedTreeIdx, setSelectedTreeIdx] = useState<number>(0);
  const [lightboxItem, setLightboxItem] = useState<SymptomGuideItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<ZoneRecord[]>('/zones'),
      api.get<SymptomGuideItem[]>('/inspections/symptoms-catalog'),
    ])
      .then(([zList, cat]) => {
        setZones(zList);
        setCatalog(cat);
        const initialId = zoneId || zList[0]?.id || '';
        setSelectedZoneId(initialId);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المناطق الزراعية.');
        setLoading(false);
      });
  }, [zoneId]);

  useEffect(() => {
    if (!selectedZoneId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .get<any>(`/zones/${selectedZoneId}`)
      .then((detail) => {
        setZoneDetail(detail);
        setSelectedTreeIdx(0);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'تعذّر تحميل تحليل المنطقة.');
      })
      .finally(() => setLoading(false));
  }, [selectedZoneId]);

  const handleGenerateZoneReport = async () => {
    if (!zoneDetail) return;
    setError('');
    setSuccess('');
    try {
      const rep = await api.post<{ reportCode: string }>('/reports', {
        farmId: zoneDetail.farmId,
        title: `تقرير تحليل المنطقة ${zoneDetail.code} — ${zoneDetail.farm.name}`,
      });
      setSuccess(`تم إصدار التقرير ${rep.reportCode} وحفظه في سجل التقارير.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إصدار التقرير.');
    }
  };

  const handleApproveRec = async (caseId: string, recId: string) => {
    try {
      await api.patch(`/cases/${caseId}/recommendations/${recId}/review`, {
        reviewStatus: 'APPROVED',
      });
      setSuccess('تم اعتماد التوصية بنجاح.');
      const refreshed = await api.get<any>(`/zones/${selectedZoneId}`);
      setZoneDetail(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر اعتماد التوصية.');
    }
  };

  const trees: any[] = zoneDetail?.trees || [];
  const cases: any[] = zoneDetail?.cases || [];
  const inspections: any[] = zoneDetail?.inspections || [];
  const latestReading = zoneDetail?.sensorReadings?.[0] || null;
  const recentMissions: any[] = zoneDetail?.droneMissions || [];
  const openCases = cases.filter((c) => c.followUpStatus !== 'CLOSED');
  const affectedTreesCount = trees.filter((t) => t.healthStatus !== 'HEALTHY').length;
  const zoneHealthScore =
    trees.length > 0
      ? Math.round(
          trees.reduce((sum, t) => sum + (HEALTH_WEIGHT[t.healthStatus as HealthStatus] ?? 100), 0) /
            trees.length,
        )
      : 100;

  const selectedTree = trees[selectedTreeIdx] || null;
  const primaryCase = openCases[0] || cases[0] || null;
  const primaryRec = primaryCase?.recommendations?.[0] || null;
  const nextTask = primaryCase?.tasks?.find((t: any) => t.status !== 'DONE') || primaryCase?.tasks?.[0] || null;

  const openDiseaseLightboxForText = (text: string, symptoms: string[] = []) => {
    const imgUrl = matchDiseaseImage(text, symptoms);
    const matched = catalog.find((c) => c.imageUrl === imgUrl) || catalog[0];
    if (matched) setLightboxItem(matched);
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Top Header Bar (Matches Web 1920-6) */}
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-secondary">
            <ArrowRight size={15} /> العودة للوحة التحكم
          </Link>
          <select
            className="select"
            style={{ width: 290, fontWeight: 700 }}
            value={selectedZoneId}
            onChange={(e) => {
              setSelectedZoneId(e.target.value);
              navigate(`/zones/${e.target.value}`);
            }}
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                تحليل المنطقة {z.code} — {z.farm.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(isSupervisor || isAdmin) && zoneDetail && (
            <Link to={`/inspections?zoneId=${zoneDetail.id}`} className="btn btn-primary">
              <ClipboardPlus size={16} /> تسجيل ملاحظة ميدانية بالمنطقة
            </Link>
          )}
          <button type="button" className="btn btn-secondary" onClick={handleGenerateZoneReport}>
            <Download size={15} /> تصدير تقرير المنطقة
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">جارٍ تحميل بيانات وتحليل المنطقة من PostgreSQL...</div>
      ) : !zoneDetail ? (
        <div className="card empty-state">لا توجد مناطق زراعية متاحة للعرض.</div>
      ) : (
        <>
          {/* ====================================================================
              TOP 2-COLUMN ANALYSIS GRID (Matches Web 1920-6 Layout!)
             ==================================================================== */}
          <div className="zone-analysis-grid">
            {/* Interactive Orchard Plot Map with Live Tree Pins */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div className="orchard-map-frame">
                <div className="map-overlay-toggle">
                  <button
                    type="button"
                    className={`map-toggle-btn${mapMode === 'health' ? ' active' : ''}`}
                    onClick={() => setMapMode('health')}
                  >
                    خريطة الصحة والأشجار
                  </button>
                  <button
                    type="button"
                    className={`map-toggle-btn${mapMode === 'original' ? ' active' : ''}`}
                    onClick={() => setMapMode('original')}
                  >
                    الصورة الأصلية للمربع
                  </button>
                </div>

                <img
                  src="/images/orchard-plot.jpg"
                  alt={`خريطة المربع ${zoneDetail.code}`}
                  className={`orchard-map-img${mapMode === 'health' ? ' health-mode' : ''}`}
                />

                {mapMode === 'health' &&
                  trees.slice(0, TREE_PIN_POSITIONS.length).map((t, idx) => {
                    const pos = TREE_PIN_POSITIONS[idx];
                    const bg = HEALTH_PIN_COLOR[t.healthStatus as HealthStatus] || '#1B8244';
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`tree-marker${selectedTreeIdx === idx ? ' active' : ''}`}
                        style={{ top: pos.top, left: pos.left, background: bg }}
                        onClick={() => setSelectedTreeIdx(idx)}
                        title={`${t.treeCode} — ${t.variety || 'ليمون'}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}

                <div
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    background: 'rgba(13, 51, 33, 0.85)',
                    color: '#FFFFFF',
                    padding: '6px 12px',
                    borderRadius: 10,
                    fontSize: 12.5,
                    fontWeight: 800,
                  }}
                >
                  {zoneDetail.code} · {zoneDetail.name}
                </div>

                <div className="map-legend">
                  <span>حالة الشجرة:</span>
                  <span style={{ color: '#1B8244' }}>● سليمة</span>
                  <span style={{ color: '#78B833' }}>● انتباه</span>
                  <span style={{ color: '#E88718' }}>● تحذير</span>
                  <span style={{ color: '#D9383A' }}>● حرجة</span>
                </div>
              </div>

              {/* Selected Tree Quick Inspector */}
              {selectedTree && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: '#F5FAF7',
                    border: '1px solid #DCE7E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: HEALTH_PIN_COLOR[selectedTree.healthStatus as HealthStatus],
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      {selectedTreeIdx + 1}
                    </span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>
                        {selectedTree.treeCode} — {selectedTree.variety || 'ليمون بلدي'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        QR: {selectedTree.qrCode} · {selectedTree.rowLabel || '—'} ·{' '}
                        {selectedTree._count?.inspections ?? 0} ملاحظات · {selectedTree._count?.cases ?? 0} حالات
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <HealthBadge status={selectedTree.healthStatus} />
                    {(isSupervisor || isAdmin) && (
                      <Link
                        to={`/inspections?zoneId=${zoneDetail.id}`}
                        className="btn btn-primary btn-sm"
                      >
                        تسجيل ملاحظة لها
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Executive Diagnostic Summary Card (Matches Web 1920-6 Main Result!) */}
            <div className="card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="card-title">
                  <AlertTriangle size={18} color={openCases.length > 0 ? '#D9383A' : '#1B8244'} />
                  الملخص التشغيلي للقطاع {zoneDetail.code}
                </div>
                <span className={`badge ${openCases.length > 0 ? 'badge-danger' : 'badge-success'}`}>
                  {openCases.length > 0 ? `${openCases.length} حالة مفتوحة` : 'مستقر'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: 14,
                  background: '#F6FAF8',
                  borderRadius: 14,
                  border: '1px solid #DCE7E1',
                }}
              >
                <RadialRing value={zoneHealthScore} size={96} strokeWidth={9} label="مؤشر الصحة" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, fontWeight: 800, color: openCases.length > 0 ? '#B42323' : '#0F6A38' }}>
                    {primaryCase ? primaryCase.title : 'لا توجد حالات مفتوحة حاليًا في هذا القطاع'}
                  </div>
                  <div style={{ display: 'flex', gap: 14, marginTop: 8, fontSize: 12.5, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span>
                      <Trees size={14} style={{ verticalAlign: 'middle' }} /> الأشجار المتأثرة:{' '}
                      <strong>{affectedTreesCount} من {trees.length}</strong>
                    </span>
                    {zoneDetail.areaSqm && <span>المساحة: <strong>{Number(zoneDetail.areaSqm).toLocaleString()} م²</strong></span>}
                    {zoneDetail.soilType && <span>التربة: <strong>{zoneDetail.soilType}</strong></span>}
                  </div>
                </div>
              </div>

              {/* Numbered Supporting Field Evidence (01, 02, 03...) */}
              <div>
                <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 8 }}>
                  الأدلة والملاحظات الميدانية الداعمة ({inspections.length})
                </div>
                {inspections.length === 0 ? (
                  <div className="empty-state" style={{ padding: 16 }}>
                    لا توجد ملاحظات مسجلة في هذا القطاع بعد.
                  </div>
                ) : (
                  inspections.slice(0, 4).map((ins, i) => (
                    <div
                      key={ins.id}
                      className="feed-item"
                      style={{ cursor: 'pointer', alignItems: 'center' }}
                      onClick={() => openDiseaseLightboxForText(ins.observationText, ins.symptoms)}
                    >
                      <span
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 8,
                          background: '#E6F5EC',
                          color: '#0F6A38',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 12,
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{ins.observationText}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {ins.tree?.treeCode || zoneDetail.code} · {ins.inspector.fullName} · {formatDateOnlyAr(ins.capturedAt)}
                        </div>
                      </div>
                      {ins.severityEstimate && <PriorityBadge priority={ins.severityEstimate} />}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* ====================================================================
              VISUAL EVIDENCE & DISEASE PHOTOS STRIP (Matches Web 1920-6!)
             ==================================================================== */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">الأدلة البصرية وصور الأعراض المرتبطة بالقطاع (اضغط للتكبير)</div>
              <span className="badge badge-info">صور مرجعية تعبيرية مرتبطة بالسجلات</span>
            </div>

            <div className="evidence-strip">
              {inspections.slice(0, 5).map((ins, idx) => {
                const imgUrl = matchDiseaseImage(ins.observationText, ins.symptoms);
                return (
                  <div
                    key={ins.id}
                    className="evidence-thumb-card"
                    onClick={() => openDiseaseLightboxForText(ins.observationText, ins.symptoms)}
                  >
                    <div style={{ position: 'relative', height: 112 }}>
                      <img
                        src={imgUrl}
                        alt={ins.observationText}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: '#0F6A38',
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {idx + 1}
                      </span>
                    </div>
                    <div style={{ padding: '8px 10px' }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 12,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {ins.tree?.treeCode || zoneDetail.code}: {ins.observationText}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {formatDateOnlyAr(ins.capturedAt)}
                      </div>
                    </div>
                  </div>
                );
              })}

              {(isSupervisor || isAdmin) && (
                <Link to={`/inspections?zoneId=${zoneDetail.id}`} className="evidence-add-card">
                  <Plus size={26} />
                  <span>إضافة ملاحظة / دليل جديد</span>
                </Link>
              )}
            </div>

            {/* ====================================================================
                LIVE SOIL & TELEMETRY STRIP (Exact Web 1920-6 Strip!)
               ==================================================================== */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 12,
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1px solid var(--border)',
              }}
            >
              <div style={{ background: '#F2F9FD', border: '1px solid #CFE7F6', borderRadius: 12, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#0B5D8A', fontWeight: 700 }}>
                  <span>رطوبة التربة (%)</span>
                  <Droplets size={16} />
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#142F20', marginTop: 4 }}>
                  {latestReading?.soilMoisturePct != null ? `${Number(latestReading.soilMoisturePct)}%` : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {latestReading ? `جودة: ${latestReading.qualityFlag}` : 'بانتظار قراءة حساس'}
                </div>
              </div>

              <div style={{ background: '#F3FAF6', border: '1px solid #CCE8D7', borderRadius: 12, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#0F6A38', fontWeight: 700 }}>
                  <span>حموضة التربة pH</span>
                  <FlaskConical size={16} />
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#142F20', marginTop: 4 }}>
                  {latestReading?.soilPh != null ? Number(latestReading.soilPh) : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>النطاق المثالي: 6.0 – 7.0</div>
              </div>

              <div style={{ background: '#FFF9EE', border: '1px solid #F6DCAA', borderRadius: 12, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#B45F06', fontWeight: 700 }}>
                  <span>حرارة التربة (°C)</span>
                  <Thermometer size={16} />
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#142F20', marginTop: 4 }}>
                  {latestReading?.soilTempC != null ? `${Number(latestReading.soilTempC)}°C` : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>عمق المجس: 25–30 سم</div>
              </div>

              <div style={{ background: '#F6F4FE', border: '1px solid #DDD6FE', borderRadius: 12, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6D28D9', fontWeight: 700 }}>
                  <span>الملوحة EC / مهام الدرون</span>
                  <Zap size={16} />
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#142F20', marginTop: 4 }}>
                  {latestReading?.soilEcUsCm != null ? `${Number(latestReading.soilEcUsCm)} µS` : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Radar size={12} /> {recentMissions.length} مهام مسح جوي ·{' '}
                  <Link to="/sensors" style={{ color: '#0F6A38', fontWeight: 700 }}>إرشاد الري</Link>
                </div>
              </div>
            </div>
          </div>

          {/* ====================================================================
              BOTTOM ACTION & FOLLOW-UP PLAN PANEL (Matches Web 1920-6!)
             ==================================================================== */}
          <div className="dashboard-bottom-grid">
            {/* Required Actions Card */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-title" style={{ marginBottom: 12 }}>الإجراء المطلوب</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {primaryRec && primaryRec.reviewStatus === 'PENDING' && (isOwner || isSupervisor || isAdmin) ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleApproveRec(primaryCase.id, primaryRec.id)}
                  >
                    <CheckCircle2 size={16} /> اعتماد التوصية الموثّقة
                  </button>
                ) : (
                  <Link to="/cases" className="btn btn-primary">
                    <ShieldCheck size={16} /> فتح مساحة إدارة الحالات
                  </Link>
                )}

                <Link to={`/inspections?zoneId=${zoneDetail.id}`} className="btn btn-secondary">
                  <ClipboardPlus size={16} /> تسجيل فحص أو ملاحظة ميدانية
                </Link>

                <button type="button" className="btn btn-secondary" onClick={handleGenerateZoneReport}>
                  <Download size={16} /> إصدار تقرير ثابت للقطاع
                </button>
              </div>
            </div>

            {/* Documented Recommendation & Workflow */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div className="card-title">التوصية والإجراء الموثّق</div>
                {primaryCase && <CaseStatusBadge status={primaryCase.followUpStatus} />}
              </div>
              {primaryRec ? (
                <div style={{ fontSize: 13 }}>
                  <div style={{ fontWeight: 700, marginBottom: 5 }}>{primaryRec.actionText}</div>
                  <div style={{ color: 'var(--muted)', marginBottom: 4 }}>
                    <strong>السبب:</strong> {primaryRec.reason}
                  </div>
                  <div style={{ color: '#0E8B69', fontWeight: 600, fontSize: 12 }}>
                    المصدر الإرشادي: {primaryRec.scientificSource}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  لا توجد توصية مضافة بعد لأحدث حالة في هذا القطاع. يمكن للمشرف إضافة توصية موثّقة بالمصدر العلمي من صفحة الحالات.
                </div>
              )}
            </div>

            {/* Follow-Up Schedule Card */}
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-title" style={{ marginBottom: 10 }}>
                <CalendarClock size={18} color="#1B8244" />
                المتابعة وإعادة المعاينة
              </div>
              {nextTask ? (
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{nextTask.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                    المسؤول: <strong>{nextTask.assignee?.fullName}</strong>
                  </div>
                  <div style={{ fontSize: 13, color: '#0F6A38', fontWeight: 700, marginTop: 6 }}>
                    موعد الاستحقاق: {formatDateAr(nextTask.dueDate)}
                  </div>
                  <Link to="/tasks" className="btn btn-secondary btn-sm" style={{ marginTop: 10, width: '100%' }}>
                    إدارة مهام المتابعة
                  </Link>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: 13, color: 'var(--muted)' }}>
                    لا توجد مهمة متابعة مفتوحة حاليًا في هذا القطاع.
                  </p>
                  <Link to="/tasks" className="btn btn-secondary btn-sm" style={{ marginTop: 10, width: '100%' }}>
                    جدولة مهمة متابعة
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="alert alert-info" style={{ marginTop: 16 }}>
            <span>
              <strong>ضابط علمي وميداني:</strong> تُعرض الصور المرجعية ومؤشرات القطاع لمساندة القرار الزراعي فقط؛ ولا يُصدر النظام أي وصفات كيميائية تلقائية دون مراجعة واعتماد مختص زراعي مخوّل.
            </span>
          </div>
        </>
      )}

      <DiseaseLightbox
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
        onUseSymptom={
          isSupervisor || isAdmin
            ? (item) =>
                navigate(
                  `/inspections?zoneId=${selectedZoneId}&symptom=${encodeURIComponent(item.label)}`,
                )
            : undefined
        }
      />
    </div>
  );
};
