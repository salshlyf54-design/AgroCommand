import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ClipboardPlus, Eye, FolderPlus, Info, Search, Upload } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { DiseaseLightbox } from '../../shared/components/Charts';
import { formatDateAr, PriorityBadge } from '../../shared/components/StatusBadge';
import {
  FarmSummary,
  InspectionRecord,
  matchDiseaseImage,
  METHOD_LABELS,
  PriorityLevel,
  SymptomGuideItem,
  TreeRecord,
  ZoneRecord,
} from '../../types/domain';

export const InspectionsPage: React.FC = () => {
  const { isAdmin, isSupervisor } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [symptomCatalog, setSymptomCatalog] = useState<SymptomGuideItem[]>([]);
  const [lightboxItem, setLightboxItem] = useState<SymptomGuideItem | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Supervisor Text Observation Form (no image or AI required!)
  const [farmId, setFarmId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [treeId, setTreeId] = useState('');
  const [observationText, setObservationText] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [severityEstimate, setSeverityEstimate] = useState<PriorityLevel>('HIGH');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploadingForId, setUploadingForId] = useState<string | null>(null);
  const [openCaseNow, setOpenCaseNow] = useState(false);
  const [caseTitle, setCaseTitle] = useState('');
  const [assignTaskNow, setAssignTaskNow] = useState(false);
  const [taskTitle, setTaskTitle] = useState('متابعة ميدانية وإعادة معاينة الشجرة');
  const [taskDueDate, setTaskDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [farmList, zoneList, treeList, inspList, catalog] = await Promise.all([
        api.get<FarmSummary[]>('/farms'),
        api.get<ZoneRecord[]>('/zones'),
        api.get<TreeRecord[]>('/trees'),
        api.get<InspectionRecord[]>(
          search.trim()
            ? `/inspections?search=${encodeURIComponent(search.trim())}`
            : '/inspections',
        ),
        api.get<SymptomGuideItem[]>('/inspections/symptoms-catalog'),
      ]);
      setFarms(farmList);
      setZones(zoneList);
      setTrees(treeList);
      setInspections(inspList);
      setSymptomCatalog(catalog);

      const paramZone = searchParams.get('zoneId');
      const paramSymptom = searchParams.get('symptom');

      if (!farmId && farmList.length > 0) {
        const matchedZone = paramZone ? zoneList.find((z) => z.id === paramZone) : null;
        const fId = matchedZone ? matchedZone.farmId : farmList[0].id;
        setFarmId(fId);
        const fZones = zoneList.filter((z) => z.farmId === fId);
        const targetZoneId = matchedZone ? matchedZone.id : fZones[0]?.id || '';
        setZoneId(targetZoneId);
        const zTrees = treeList.filter((t) => t.zoneId === targetZoneId);
        if (zTrees.length > 0) setTreeId(zTrees[0].id);
      }

      if (paramSymptom && selectedSymptoms.length === 0) {
        setSelectedSymptoms([paramSymptom]);
        if (!observationText) setObservationText(paramSymptom);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات الملاحظات والفحوص.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredZones = zones.filter((z) => z.farmId === farmId);
  const filteredTrees = trees.filter(
    (t) => t.farmId === farmId && (!zoneId || t.zoneId === zoneId),
  );

  const toggleSymptom = (item: SymptomGuideItem) => {
    setSelectedSymptoms((prev) =>
      prev.includes(item.label)
        ? prev.filter((x) => x !== item.label)
        : [...prev, item.label],
    );
    if (!observationText.trim()) {
      setObservationText(item.label);
    }
    setSeverityEstimate(item.severityLevel);
  };

  const handleSubmitObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!farmId || !zoneId) {
      setError('يرجى اختيار المزرعة والمنطقة الزراعية.');
      return;
    }
    if (observationText.trim().length < 3) {
      setError('يرجى إدخال نص الملاحظة الميدانية (3 أحرف على الأقل).');
      return;
    }

    setSubmitting(true);
    try {
      const createdInsp = await api.post<InspectionRecord>('/inspections', {
        farmId,
        zoneId,
        treeId: treeId || undefined,
        method: 'MANUAL_OBSERVATION',
        observationText: observationText.trim(),
        symptoms: selectedSymptoms,
        severityEstimate,
      });

      let msg = `تم تسجيل الملاحظة الميدانية بنجاح دون الحاجة لصورة أو تشخيص آلي.`;

      if (attachedFile) {
        const fd = new FormData();
        fd.append('file', attachedFile);
        fd.append('source', 'UPLOAD');
        await api.upload(`/inspections/${createdInsp.id}/images`, fd);
        msg = 'تم تسجيل الملاحظة ورفع الصورة الميدانية وفحص جودتها بنجاح.';
      }

      if (openCaseNow) {
        const selectedTreeObj = trees.find((t) => t.id === treeId);
        const finalTitle =
          caseTitle.trim() ||
          `${observationText.trim().slice(0, 60)}${
            selectedTreeObj ? ` — ${selectedTreeObj.treeCode}` : ''
          }`;

        const createdCase = await api.post<{ id: string; caseCode: string }>('/cases', {
          farmId,
          zoneId,
          treeId: treeId || undefined,
          inspectionId: createdInsp.id,
          title: finalTitle,
          description: observationText.trim(),
          sourceType: 'OBSERVATION',
          priority: severityEstimate,
          healthStatus:
            severityEstimate === 'CRITICAL'
              ? 'CRITICAL'
              : severityEstimate === 'HIGH'
              ? 'WARNING'
              : 'ATTENTION',
        });

        msg += ` وتم فتح الحالة ${createdCase.caseCode}.`;

        if (assignTaskNow && taskTitle.trim() && taskDueDate) {
          const createdTask = await api.post<{ taskCode: string }>('/tasks', {
            caseId: createdCase.id,
            title: taskTitle.trim(),
            instructions: `متابعة الملاحظة: ${observationText.trim()}`,
            dueDate: new Date(taskDueDate).toISOString(),
          });
          msg += ` وأُسندت مهمة المتابعة ${createdTask.taskCode} بموعد ${taskDueDate}.`;
        }
      }

      setSuccess(msg);
      setObservationText('');
      setSelectedSymptoms([]);
      setCaseTitle('');
      setAttachedFile(null);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ الملاحظة الميدانية.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickImageUpload = async (inspectionId: string, file: File | null) => {
    if (!file) return;
    setUploadingForId(inspectionId);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('source', 'UPLOAD');
      await api.upload(`/inspections/${inspectionId}/images`, fd);
      setSuccess('تم رفع صورة الفحص الميداني وتوثيق جودتها بنجاح (M06).');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر رفع الصورة.');
    } finally {
      setUploadingForId(null);
    }
  };

  const handleImageQualityUpdate = async (
    imageId: string,
    qualityStatus: 'APPROVED' | 'NEEDS_RETAKE' | 'OUT_OF_SCOPE',
  ) => {
    try {
      await api.patch(`/inspections/images/${imageId}/quality`, { qualityStatus });
      setSuccess('تم تحديث حالة جودة الصورة الميدانية.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحديث حالة الصورة.');
    }
  };

  const selectedGuideItems = symptomCatalog.filter((item) =>
    selectedSymptoms.includes(item.label),
  );

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {(isSupervisor || isAdmin) && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <ClipboardPlus size={19} color="#1B8244" />
              نموذج تسجيل ملاحظة ميدانية على شجرة ليمون (بالدليل البصري للأمراض — لا يشترط رفع صورة)
            </div>
            <span className="badge badge-success">يُكمل FR-06 / FR-38 على الويب</span>
          </div>

          <form onSubmit={handleSubmitObservation}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="obs-farm">المزرعة *</label>
                <select
                  id="obs-farm"
                  className="select"
                  value={farmId}
                  onChange={(e) => {
                    const nextFarm = e.target.value;
                    setFarmId(nextFarm);
                    const zList = zones.filter((z) => z.farmId === nextFarm);
                    const nextZone = zList[0]?.id || '';
                    setZoneId(nextZone);
                    const tList = trees.filter((t) => t.zoneId === nextZone);
                    setTreeId(tList[0]?.id || '');
                  }}
                  required
                >
                  <option value="">اختر المزرعة...</option>
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="obs-zone">المنطقة الزراعية *</label>
                <select
                  id="obs-zone"
                  className="select"
                  value={zoneId}
                  onChange={(e) => {
                    const nextZone = e.target.value;
                    setZoneId(nextZone);
                    const tList = trees.filter((t) => t.zoneId === nextZone);
                    setTreeId(tList[0]?.id || '');
                  }}
                  required
                >
                  <option value="">اختر المنطقة...</option>
                  {filteredZones.map((z) => (
                    <option key={z.id} value={z.id}>{z.code} — {z.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="obs-tree">شجرة الليمون</label>
                <select
                  id="obs-tree"
                  className="select"
                  value={treeId}
                  onChange={(e) => setTreeId(e.target.value)}
                >
                  <option value="">على مستوى المنطقة (بدون شجرة محددة)</option>
                  {filteredTrees.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.treeCode} — {t.variety || 'ليمون'} ({t.rowLabel || '—'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="obs-severity">التقدير الأولي للأولوية</label>
                <select
                  id="obs-severity"
                  className="select"
                  value={severityEstimate}
                  onChange={(e) => setSeverityEstimate(e.target.value as PriorityLevel)}
                >
                  <option value="LOW">منخفضة</option>
                  <option value="MEDIUM">متوسطة</option>
                  <option value="HIGH">عالية</option>
                  <option value="CRITICAL">حرجة</option>
                </select>
              </div>
            </div>

            {/* Expressive Visual Symptom Selector Cards with High-Res Photos! */}
            <div className="field" style={{ marginTop: 6 }}>
              <label>اختر العَرَض أو المرض المرصود من الدليل البصري (اختياري — انقر للاختيار أو زر العين للتكبير):</label>
              <div className="disease-atlas-grid" style={{ marginTop: 6 }}>
                {symptomCatalog.map((item) => {
                  const isSelected = selectedSymptoms.includes(item.label);
                  return (
                    <div
                      key={item.code}
                      className={`disease-card${isSelected ? ' selected' : ''}`}
                      onClick={() => toggleSymptom(item)}
                    >
                      <div className="disease-card-img-wrap" style={{ height: 112 }}>
                        <img src={item.imageUrl} alt={item.label} />
                        <div className="disease-card-overlay-badge">
                          {isSelected ? (
                            <span className="badge badge-success">
                              <Check size={12} /> محدد
                            </span>
                          ) : (
                            <PriorityBadge priority={item.severityLevel} />
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{
                            position: 'absolute',
                            bottom: 6,
                            left: 6,
                            padding: '4px 7px',
                            background: 'rgba(255,255,255,0.9)',
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxItem(item);
                          }}
                          title="معاينة تفاصيل المرض"
                        >
                          <Eye size={13} />
                        </button>
                      </div>
                      <div className="disease-card-body" style={{ padding: '9px 10px' }}>
                        <div className="disease-card-title" style={{ fontSize: 13 }}>
                          {item.label}
                        </div>
                        <div className="disease-card-sub" style={{ fontSize: 11 }}>
                          {item.category}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedGuideItems.length > 0 && (
              <div
                className="alert alert-info"
                style={{ flexDirection: 'column', alignItems: 'flex-start' }}
              >
                <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Info size={16} /> إرشاد الفحص الميداني الموثّق (ليس وصفة علاجية ملزمة):
                </div>
                {selectedGuideItems.map((g) => (
                  <div key={g.code} style={{ fontSize: 13 }}>
                    <strong>{g.label}:</strong> {g.possibleCauses} — <em>نقطة التحقق:</em>{' '}
                    {g.fieldCheckHint}
                  </div>
                ))}
              </div>
            )}

            <div className="field">
              <label htmlFor="obs-text">نص الملاحظة الميدانية *</label>
              <textarea
                id="obs-text"
                className="textarea"
                placeholder="مثال: اصفرار الأوراق الحديثة في الجهة الشرقية للشجرة مع تبقّع طفيف..."
                value={observationText}
                onChange={(e) => setObservationText(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                background: '#F6FAF8',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 14,
                marginBottom: 14,
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={openCaseNow}
                  onChange={(e) => setOpenCaseNow(e.target.checked)}
                />
                فتح حالة زراعية مباشرة من هذه الملاحظة
              </label>

              {openCaseNow && (
                <div style={{ marginTop: 12 }}>
                  <div className="field">
                    <label>عنوان الحالة (اختياري — يُولَّد تلقائيًا من الملاحظة إن تُرك فارغًا)</label>
                    <input
                      className="input"
                      placeholder="مثال: متابعة اصفرار الأوراق على الشجرة TREE-024"
                      value={caseTitle}
                      onChange={(e) => setCaseTitle(e.target.value)}
                    />
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, cursor: 'pointer', marginBottom: 10 }}>
                    <input
                      type="checkbox"
                      checked={assignTaskNow}
                      onChange={(e) => setAssignTaskNow(e.target.checked)}
                    />
                    إسناد مهمة متابعة بموعد استحقاق مباشرة
                  </label>

                  {assignTaskNow && (
                    <div className="form-grid">
                      <div className="field">
                        <label>عنوان مهمة المتابعة *</label>
                        <input
                          className="input"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>موعد الاستحقاق *</label>
                        <input
                          className="input"
                          type="date"
                          value={taskDueDate}
                          onChange={(e) => setTaskDueDate(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Optional Real Field Photo Upload (M06 / FR-10, 11) */}
            <div className="field" style={{ background: '#F6FAF8', padding: 12, borderRadius: 12, border: '1px dashed #B9D4C5', marginBottom: 14 }}>
              <label htmlFor="obs-file" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Upload size={15} color="#0F6A38" />
                إرفاق صورة ميدانية أو جوية فعلية (اختياري تمامًا — JPG/PNG/WEBP حتى 8MB):
              </label>
              <input
                id="obs-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setAttachedFile(e.target.files?.[0] || null)}
              />
              {attachedFile && (
                <div style={{ fontSize: 12, color: '#0F6A38', marginTop: 4, fontWeight: 700 }}>
                  جاهز للرفع: {attachedFile.name} ({Math.round(attachedFile.size / 1024)} KB)
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'جارٍ الحفظ...'
                : openCaseNow
                ? 'حفظ الملاحظة وفتح الحالة'
                : 'حفظ الملاحظة الميدانية'}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="card-title">سجل الملاحظات والفحوص الميدانية ({inspections.length})</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              style={{ width: 240 }}
              placeholder="ابحث بنص الملاحظة أو الشجرة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
            />
            <button type="button" className="btn btn-secondary" onClick={loadData}>
              <Search size={15} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">جارٍ التحميل...</div>
        ) : inspections.length === 0 ? (
          <div className="empty-state">لا توجد ملاحظات أو فحوص مسجلة بعد.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الدليل والملاحظة</th>
                  <th>المزرعة / المنطقة / الشجرة</th>
                  <th>طريقة الفحص</th>
                  <th>الأولوية</th>
                  <th>بواسطة / التوقيت</th>
                  <th>الحالات المرتبطة</th>
                </tr>
              </thead>
              <tbody>
                {inspections.map((ins) => {
                  const uploadedImg = ins.images?.[0];
                  const thumb = uploadedImg?.fileUrl || ins.imageRef || matchDiseaseImage(ins.observationText, ins.symptoms);
                  return (
                    <tr key={ins.id}>
                      <td style={{ maxWidth: 380 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={thumb}
                            alt="مرجع العَرَض"
                            style={{
                              width: 50,
                              height: 50,
                              borderRadius: 10,
                              objectFit: 'cover',
                              flexShrink: 0,
                              cursor: 'pointer',
                              border: uploadedImg ? '2px solid #1B8244' : '1px solid #DCE7E1',
                            }}
                            onClick={() => {
                              const match = symptomCatalog.find((c) => c.imageUrl === thumb) || symptomCatalog[0];
                              if (match) setLightboxItem(uploadedImg ? { ...match, imageUrl: uploadedImg.fileUrl, label: ins.observationText.slice(0, 60) } : match);
                            }}
                          />
                          <div>
                            <strong>{ins.observationText}</strong>
                            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                              {ins.symptoms.map((s) => (
                                <span key={s} className="badge badge-muted">{s}</span>
                              ))}
                              {uploadedImg && (
                                <span
                                  className={`badge ${
                                    uploadedImg.qualityStatus === 'APPROVED'
                                      ? 'badge-success'
                                      : uploadedImg.qualityStatus === 'NEEDS_RETAKE'
                                      ? 'badge-warning'
                                      : 'badge-danger'
                                  }`}
                                >
                                  {uploadedImg.qualityStatus === 'APPROVED'
                                    ? `صورة مرفوعة (${ins.images?.length})`
                                    : uploadedImg.qualityStatus === 'NEEDS_RETAKE'
                                    ? 'تحتاج إعادة تصوير'
                                    : 'خارج النطاق'}
                                </span>
                              )}
                            </div>
                            {uploadedImg && (isSupervisor || isAdmin) && (
                              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                                {uploadedImg.qualityStatus !== 'NEEDS_RETAKE' && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: 11, padding: '2px 7px' }}
                                    onClick={() => handleImageQualityUpdate(uploadedImg.id, 'NEEDS_RETAKE')}
                                  >
                                    طلب إعادة تصوير
                                  </button>
                                )}
                                {uploadedImg.qualityStatus !== 'APPROVED' && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    style={{ fontSize: 11, padding: '2px 7px' }}
                                    onClick={() => handleImageQualityUpdate(uploadedImg.id, 'APPROVED')}
                                  >
                                    اعتماد الجودة
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div><strong>{ins.tree?.treeCode || 'على مستوى المنطقة'}</strong></div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {ins.zone.code} · {ins.farm.name}
                        </div>
                      </td>
                      <td>{METHOD_LABELS[ins.method]}</td>
                      <td>{ins.severityEstimate ? <PriorityBadge priority={ins.severityEstimate} /> : '—'}</td>
                      <td>
                        <div>{ins.inspector.fullName}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{formatDateAr(ins.capturedAt)}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className="badge badge-info">{ins._count?.cases ?? 0} حالة</span>
                          {(isSupervisor || isAdmin) && (
                            <>
                              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', marginBottom: 0 }}>
                                <Upload size={13} /> {uploadingForId === ins.id ? '...' : 'صورة'}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  style={{ display: 'none' }}
                                  onChange={(e) => handleQuickImageUpload(ins.id, e.target.files?.[0] || null)}
                                />
                              </label>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => navigate(`/cases?fromInspection=${ins.id}`)}
                              >
                                <FolderPlus size={14} /> فتح حالة
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DiseaseLightbox
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
        onUseSymptom={isSupervisor || isAdmin ? (item) => toggleSymptom(item) : undefined}
      />
    </div>
  );
};
