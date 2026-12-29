import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle, Eye, Plus, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import {
  CaseStatusBadge,
  formatDateAr,
  formatDateOnlyAr,
  HealthBadge,
  OutcomeBadge,
  PriorityBadge,
  TaskStatusBadge,
} from '../../shared/components/StatusBadge';
import {
  CaseFollowUpStatus,
  CaseRecord,
  FarmSummary,
  FollowUpOutcome,
  HealthStatus,
  InspectionRecord,
  PriorityLevel,
  TreeRecord,
  ZoneRecord,
  matchDiseaseImage,
} from '../../types/domain';

export const CasesPage: React.FC = () => {
  const { isAdmin, isOwner, isSupervisor, isReviewer } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Open Case Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    farmId: '',
    zoneId: '',
    treeId: '',
    inspectionId: '',
    title: '',
    description: '',
    priority: 'HIGH' as PriorityLevel,
    healthStatus: 'WARNING' as HealthStatus,
  });

  // Case Details Modal
  const [activeCase, setActiveCase] = useState<CaseRecord | null>(null);
  const [previewImg, setPreviewImg] = useState<{ src: string; title: string; subtitle?: string } | null>(null);
  const [recForm, setRecForm] = useState({
    actionText: '',
    reason: '',
    scientificSource: 'دليل إرشاد الحمضيات المعتمد (UF/IFAS / FAO 56)',
    applicationConditions: '',
  });
  const [taskForm, setTaskForm] = useState({
    title: '',
    instructions: '',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  });
  const [followUpForm, setFollowUpForm] = useState({
    comparisonNotes: '',
    outcome: 'IMPROVED' as FollowUpOutcome,
  });
  const [closeReason, setCloseReason] = useState('');
  const [reopenReason, setReopenReason] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('followUpStatus', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const qStr = qs.toString() ? `?${qs.toString()}` : '';

      const [caseList, farmList, zoneList, treeList, inspList] = await Promise.all([
        api.get<CaseRecord[]>(`/cases${qStr}`),
        api.get<FarmSummary[]>('/farms'),
        api.get<ZoneRecord[]>('/zones'),
        api.get<TreeRecord[]>('/trees'),
        api.get<InspectionRecord[]>('/inspections'),
      ]);
      setCases(caseList);
      setFarms(farmList);
      setZones(zoneList);
      setTrees(treeList);
      setInspections(inspList);

      const fromInspId = searchParams.get('fromInspection');
      if (fromInspId) {
        const matched = inspList.find((i) => i.id === fromInspId);
        if (matched) {
          setCreateForm({
            farmId: matched.farmId,
            zoneId: matched.zoneId,
            treeId: matched.treeId || '',
            inspectionId: matched.id,
            title: `متابعة ملاحظة: ${matched.observationText.slice(0, 65)}`,
            description: matched.observationText,
            priority: matched.severityEstimate || 'HIGH',
            healthStatus: 'WARNING',
          });
          setCreateOpen(true);
          setSearchParams({});
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل الحالات الزراعية.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const openCaseDetails = async (id: string) => {
    try {
      const detail = await api.get<CaseRecord>(`/cases/${id}`);
      setActiveCase(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر عرض تفاصيل الحالة.');
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/cases', {
        farmId: createForm.farmId,
        zoneId: createForm.zoneId,
        treeId: createForm.treeId || undefined,
        inspectionId: createForm.inspectionId || undefined,
        title: createForm.title,
        description: createForm.description || undefined,
        sourceType: 'OBSERVATION',
        priority: createForm.priority,
        healthStatus: createForm.healthStatus,
      });
      setSuccess('تم فتح الحالة الزراعية وإرسال تنبيه للمالك بنجاح.');
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر فتح الحالة.');
    }
  };

  const handleAddRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.post(`/cases/${activeCase.id}/recommendations`, recForm);
      setSuccess('تمت إضافة التوصية الموثقة بالمصدر.');
      setRecForm({
        actionText: '',
        reason: '',
        scientificSource: 'دليل إرشاد الحمضيات المعتمد (UF/IFAS / FAO 56)',
        applicationConditions: '',
      });
      await openCaseDetails(activeCase.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ التوصية.');
    }
  };

  const handleReviewRecommendation = async (recId: string, reviewStatus: 'APPROVED' | 'REJECTED') => {
    if (!activeCase) return;
    try {
      await api.patch(`/cases/${activeCase.id}/recommendations/${recId}/review`, { reviewStatus });
      setSuccess(reviewStatus === 'APPROVED' ? 'تم اعتماد التوصية.' : 'تم رفض التوصية.');
      await openCaseDetails(activeCase.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحديث حالة التوصية.');
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.post('/tasks', {
        caseId: activeCase.id,
        title: taskForm.title,
        instructions: taskForm.instructions || undefined,
        dueDate: new Date(taskForm.dueDate).toISOString(),
      });
      setSuccess('تم إسناد مهمة المتابعة وتحديث حالة الحالة.');
      setTaskForm({
        title: '',
        instructions: '',
        dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      });
      await openCaseDetails(activeCase.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إسناد المهمة.');
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.post(`/cases/${activeCase.id}/follow-ups`, {
        comparisonNotes: followUpForm.comparisonNotes,
        outcome: followUpForm.outcome,
      });
      setSuccess('تم توثيق مراجعة المتابعة (قبل/بعد) بنجاح.');
      setFollowUpForm({ comparisonNotes: '', outcome: 'IMPROVED' });
      await openCaseDetails(activeCase.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ مراجعة المتابعة.');
    }
  };

  const handleCloseCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.post(`/cases/${activeCase.id}/close`, {
        closeReason,
        finalHealthStatus: 'HEALTHY',
      });
      setSuccess('تم إغلاق الحالة وتحديث عدّاد الحالات المفتوحة مع حفظ سجل المتابعة بالكامل.');
      setCloseReason('');
      await openCaseDetails(activeCase.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إغلاق الحالة.');
    }
  };

  const handleReopenCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.post(`/cases/${activeCase.id}/reopen`, { reason: reopenReason });
      setSuccess('تمت إعادة فتح الحالة وتوثيق السبب في سجل المتابعة.');
      setReopenReason('');
      await openCaseDetails(activeCase.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إعادة فتح الحالة.');
    }
  };

  const openCount = cases.filter((c) => c.followUpStatus !== 'CLOSED').length;
  const closedCount = cases.filter((c) => c.followUpStatus === 'CLOSED').length;
  const awaitingCount = cases.filter((c) => c.followUpStatus === 'AWAITING_REINSPECT').length;

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">الحالات المفتوحة والنشطة</div>
          <div className="kpi-value" style={{ color: '#B45F06' }}>{openCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">بانتظار إعادة المعاينة</div>
          <div className="kpi-value" style={{ color: '#0D5C8A' }}>{awaitingCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">الحالات المغلقة (بسجل محفوظ)</div>
          <div className="kpi-value" style={{ color: '#0F6A38' }}>{closedCount}</div>
        </div>
      </div>

      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ width: 240 }}
            placeholder="بحث برمز الحالة أو الشجرة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadAll()}
          />
          <select
            className="select"
            style={{ width: 200 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">كل حالات المتابعة</option>
            <option value="OPEN">مفتوحة</option>
            <option value="ASSIGNED">مسندة لمتابعة</option>
            <option value="IN_PROGRESS">قيد التنفيذ</option>
            <option value="AWAITING_REINSPECT">بانتظار إعادة المعاينة</option>
            <option value="CLOSED">مغلقة</option>
            <option value="REOPENED">أُعيد فتحها</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={loadAll}>
            <Search size={15} /> بحث
          </button>
        </div>

        {(isSupervisor || isAdmin) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const fId = farms[0]?.id || '';
              const zId = zones.find((z) => z.farmId === fId)?.id || '';
              const tId = trees.find((t) => t.zoneId === zId)?.id || '';
              setCreateForm({
                farmId: fId,
                zoneId: zId,
                treeId: tId,
                inspectionId: '',
                title: '',
                description: '',
                priority: 'HIGH',
                healthStatus: 'WARNING',
              });
              setCreateOpen(true);
            }}
          >
            <Plus size={16} /> فتح حالة زراعية
          </button>
        )}
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">جارٍ تحميل الحالات...</div>
        ) : cases.length === 0 ? (
          <div className="empty-state">لا توجد حالات تطابق معايير البحث.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>رمز الحالة وعنوانها</th>
                  <th>المزرعة / الشجرة</th>
                  <th>الأولوية</th>
                  <th>حالة المتابعة</th>
                  <th>المهام والمتابعة</th>
                  <th>تاريخ الفتح</th>
                  <th>التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => {
                  const thumbUrl = matchDiseaseImage(`${c.title} ${c.inspection?.observationText || ''}`);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={thumbUrl}
                            alt={c.title}
                            onClick={() =>
                              setPreviewImg({
                                src: thumbUrl,
                                title: `${c.caseCode} — ${c.title}`,
                                subtitle: `${c.farm.name} · ${c.zone.code}${c.tree ? ` · ${c.tree.treeCode}` : ''}`,
                              })
                            }
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 10,
                              objectFit: 'cover',
                              cursor: 'pointer',
                              flexShrink: 0,
                              border: '1px solid var(--border)',
                            }}
                            title="انقر لتكبير الصورة المرجعية للحالة"
                          />
                          <div>
                            <strong>{c.caseCode}</strong> — {c.title}
                            {c.inspection && (
                              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                الملاحظة: {c.inspection.observationText.slice(0, 75)}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{c.tree?.treeCode || 'المنطقة'} ({c.zone.code})</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{c.farm.name}</div>
                      </td>
                      <td><PriorityBadge priority={c.priority} /></td>
                      <td><CaseStatusBadge status={c.followUpStatus} /></td>
                      <td>
                        {c.tasks.length} مهمة · {c.followUps.length} مراجعة
                      </td>
                      <td>{formatDateOnlyAr(c.openedAt)}</td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCaseDetails(c.id)}>
                          <Eye size={14} /> فتح والمتابعة
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Case Modal */}
      <Modal open={createOpen} title="فتح حالة زراعية جديدة (W011)" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateCase}>
          <div className="form-grid">
            <div className="field">
              <label>المزرعة *</label>
              <select
                className="select"
                required
                value={createForm.farmId}
                onChange={(e) => {
                  const nextFarm = e.target.value;
                  const zId = zones.find((z) => z.farmId === nextFarm)?.id || '';
                  const tId = trees.find((t) => t.zoneId === zId)?.id || '';
                  setCreateForm({ ...createForm, farmId: nextFarm, zoneId: zId, treeId: tId });
                }}
              >
                <option value="">اختر المزرعة...</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>المنطقة الزراعية *</label>
              <select
                className="select"
                required
                value={createForm.zoneId}
                onChange={(e) => {
                  const nextZone = e.target.value;
                  const tId = trees.find((t) => t.zoneId === nextZone)?.id || '';
                  setCreateForm({ ...createForm, zoneId: nextZone, treeId: tId });
                }}
              >
                <option value="">اختر المنطقة...</option>
                {zones.filter((z) => z.farmId === createForm.farmId).map((z) => (
                  <option key={z.id} value={z.id}>{z.code} — {z.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>الشجرة</label>
              <select className="select" value={createForm.treeId} onChange={(e) => setCreateForm({ ...createForm, treeId: e.target.value })}>
                <option value="">على مستوى المنطقة</option>
                {trees.filter((t) => t.zoneId === createForm.zoneId).map((t) => (
                  <option key={t.id} value={t.id}>{t.treeCode}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>الملاحظة / الفحص المرتبط (اختياري)</label>
              <select className="select" value={createForm.inspectionId} onChange={(e) => setCreateForm({ ...createForm, inspectionId: e.target.value })}>
                <option value="">بدون ربط بفحص سابق</option>
                {inspections.filter((i) => i.farmId === createForm.farmId).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.tree?.treeCode || i.zone.code}: {i.observationText.slice(0, 45)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>عنوان الحالة *</label>
            <input className="input" required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
          </div>

          <div className="form-grid">
            <div className="field">
              <label>الأولوية</label>
              <select className="select" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as PriorityLevel })}>
                <option value="LOW">منخفضة</option>
                <option value="MEDIUM">متوسطة</option>
                <option value="HIGH">عالية</option>
                <option value="CRITICAL">حرجة</option>
              </select>
            </div>
            <div className="field">
              <label>الحالة الصحية للشجرة</label>
              <select className="select" value={createForm.healthStatus} onChange={(e) => setCreateForm({ ...createForm, healthStatus: e.target.value as HealthStatus })}>
                <option value="ATTENTION">تحتاج انتباهًا</option>
                <option value="WARNING">تحذير</option>
                <option value="CRITICAL">حرجة</option>
                <option value="HEALTHY">سليمة</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>وصف الحالة</label>
            <textarea className="textarea" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
          </div>

          <button type="submit" className="btn btn-primary">فتح الحالة</button>
        </form>
      </Modal>

      {/* Case Full Workspace Modal (W011 / W032) */}
      <Modal
        open={Boolean(activeCase)}
        title={activeCase ? `${activeCase.caseCode} — ${activeCase.title}` : ''}
        onClose={() => setActiveCase(null)}
      >
        {activeCase && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <CaseStatusBadge status={activeCase.followUpStatus} />
              <PriorityBadge priority={activeCase.priority} />
              <HealthBadge status={activeCase.healthStatus} />
              <span className="badge badge-muted">
                {activeCase.farm.name} · {activeCase.zone.code} {activeCase.tree ? `· ${activeCase.tree.treeCode}` : ''}
              </span>
            </div>

            {activeCase.inspection && (
              <div style={{ padding: 12, background: '#F4FAF7', borderRadius: 12, border: '1px solid #D6E6E1', display: 'flex', gap: 12, alignItems: 'center' }}>
                <img
                  src={matchDiseaseImage(`${activeCase.title} ${activeCase.inspection.observationText}`)}
                  alt={activeCase.title}
                  onClick={() =>
                    setPreviewImg({
                      src: matchDiseaseImage(`${activeCase.title} ${activeCase.inspection?.observationText || ''}`),
                      title: `${activeCase.caseCode} — ${activeCase.title}`,
                      subtitle: activeCase.inspection?.observationText,
                    })
                  }
                  style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', cursor: 'pointer', flexShrink: 0, border: '1px solid #CFE0D6' }}
                  title="انقر لتكبير الصورة المرجعية"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>الملاحظة الميدانية الأصلية:</div>
                  <div>{activeCase.inspection.observationText}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    تاريخ التسجيل: {formatDateAr(activeCase.inspection.capturedAt)}
                  </div>
                </div>
              </div>
            )}

            {activeCase.closeReason && (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <div>
                  <strong>سبب الإغلاق / التحديث:</strong> {activeCase.closeReason}
                  {activeCase.closedAt && ` (${formatDateAr(activeCase.closedAt)})`}
                </div>
              </div>
            )}

            {/* Recommendations */}
            <div>
              <h4 style={{ marginBottom: 8 }}>التوصيات الزراعية ({activeCase.recommendations.length})</h4>
              {activeCase.recommendations.map((rec) => (
                <div key={rec.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>{rec.actionText}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    السبب: {rec.reason} · المصدر: {rec.scientificSource}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <span className={`badge ${rec.reviewStatus === 'APPROVED' ? 'badge-success' : rec.reviewStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
                      {rec.reviewStatus === 'APPROVED' ? 'معتمدة' : rec.reviewStatus === 'REJECTED' ? 'مرفوضة' : 'قيد المراجعة'}
                    </span>
                    {(isOwner || isSupervisor || isReviewer || isAdmin) && rec.reviewStatus === 'PENDING' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReviewRecommendation(rec.id, 'APPROVED')}>
                          اعتماد
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleReviewRecommendation(rec.id, 'REJECTED')}>
                          رفض
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {(isSupervisor || isReviewer || isAdmin) && (
                <form onSubmit={handleAddRecommendation} style={{ background: '#F8FCFA', padding: 12, borderRadius: 8, border: '1px solid #E3EFEA' }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>إضافة توصية موثقة</div>
                  <input className="input" style={{ marginBottom: 8 }} placeholder="نص الإجراء المقترح *" required value={recForm.actionText} onChange={(e) => setRecForm({ ...recForm, actionText: e.target.value })} />
                  <input className="input" style={{ marginBottom: 8 }} placeholder="السبب *" required value={recForm.reason} onChange={(e) => setRecForm({ ...recForm, reason: e.target.value })} />
                  <input className="input" style={{ marginBottom: 8 }} placeholder="المصدر العلمي / الإرشادي *" required value={recForm.scientificSource} onChange={(e) => setRecForm({ ...recForm, scientificSource: e.target.value })} />
                  <button type="submit" className="btn btn-secondary btn-sm">حفظ التوصية</button>
                </form>
              )}
            </div>

            {/* Tasks */}
            <div>
              <h4 style={{ marginBottom: 8 }}>مهام المتابعة ({activeCase.tasks.length})</h4>
              {activeCase.tasks.map((t) => (
                <div key={t.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{t.taskCode}</strong> — {t.title}
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      المسؤول: {t.assignee.fullName} · الموعد: {formatDateOnlyAr(t.dueDate)}
                    </div>
                  </div>
                  <TaskStatusBadge status={t.status} />
                </div>
              ))}

              {(isSupervisor || isAdmin) && activeCase.followUpStatus !== 'CLOSED' && (
                <form onSubmit={handleAssignTask} style={{ background: '#F8FCFA', padding: 12, borderRadius: 8, border: '1px solid #E3EFEA', marginTop: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>إسناد مهمة متابعة جديدة</div>
                  <div className="form-grid">
                    <input className="input" placeholder="عنوان المهمة *" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
                    <input className="input" type="date" required value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }}>إسناد المهمة</button>
                </form>
              )}
            </div>

            {/* Follow-up History */}
            <div>
              <h4 style={{ marginBottom: 8 }}>سجل مراجعات المتابعة قبل/بعد ({activeCase.followUps.length})</h4>
              {activeCase.followUps.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--muted)' }}>لم تُسجَّل مراجعة متابعة بعد.</p>
              ) : (
                activeCase.followUps.map((f) => (
                  <div key={f.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <OutcomeBadge outcome={f.outcome} />
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>{formatDateAr(f.reviewedAt)}</span>
                    </div>
                    <div>{f.comparisonNotes}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>المراجع: {f.reviewer.fullName}</div>
                  </div>
                ))
              )}

              {(isSupervisor || isReviewer || isAdmin) && (
                <form onSubmit={handleAddFollowUp} style={{ background: '#F8FCFA', padding: 12, borderRadius: 8, border: '1px solid #E3EFEA', marginTop: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>توثيق مراجعة متابعة (إعادة معاينة)</div>
                  <div className="field">
                    <select className="select" value={followUpForm.outcome} onChange={(e) => setFollowUpForm({ ...followUpForm, outcome: e.target.value as FollowUpOutcome })}>
                      <option value="IMPROVED">تحسّن ملحوظ</option>
                      <option value="UNCHANGED">لا تغيير</option>
                      <option value="WORSENED">تدهور الحالة</option>
                    </select>
                  </div>
                  <div className="field">
                    <textarea className="textarea" placeholder="ملاحظات المقارنة بين ما قبل التدخل وبعده *" required value={followUpForm.comparisonNotes} onChange={(e) => setFollowUpForm({ ...followUpForm, comparisonNotes: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-secondary btn-sm">حفظ مراجعة المتابعة</button>
                </form>
              )}
            </div>

            {/* Close / Reopen */}
            {(isSupervisor || isOwner || isAdmin) && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                {activeCase.followUpStatus !== 'CLOSED' ? (
                  <form onSubmit={handleCloseCase}>
                    <div className="field">
                      <label>إغلاق الحالة (يبقى سجل المتابعة محفوظًا ويتحدث عدّاد الحالات المفتوحة):</label>
                      <input className="input" placeholder="سبب الإغلاق الموثق *" required value={closeReason} onChange={(e) => setCloseReason(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      <CheckCircle size={15} /> إغلاق الحالة
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleReopenCase}>
                    <div className="field">
                      <label>إعادة فتح الحالة بدليل جديد:</label>
                      <input className="input" placeholder="سبب إعادة الفتح *" required value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-danger btn-sm">
                      <RotateCcw size={15} /> إعادة فتح الحالة
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(previewImg)}
        title={previewImg?.title || 'معاينة الصورة المرجعية'}
        onClose={() => setPreviewImg(null)}
      >
        {previewImg && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img
                src={previewImg.src}
                alt={previewImg.title}
                style={{ width: '100%', maxHeight: 380, objectFit: 'cover', display: 'block' }}
              />
            </div>
            {previewImg.subtitle && (
              <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>{previewImg.subtitle}</div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
