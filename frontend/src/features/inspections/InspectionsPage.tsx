import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardPlus, FolderPlus, Info, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { formatDateAr, PriorityBadge } from '../../shared/components/StatusBadge';
import {
  FarmSummary,
  InspectionRecord,
  METHOD_LABELS,
  PriorityLevel,
  SymptomGuideItem,
  TreeRecord,
  ZoneRecord,
} from '../../types/domain';

export const InspectionsPage: React.FC = () => {
  const { isAdmin, isSupervisor } = useAuth();
  const navigate = useNavigate();

  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [symptomCatalog, setSymptomCatalog] = useState<SymptomGuideItem[]>([]);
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
  const [severityEstimate, setSeverityEstimate] = useState<PriorityLevel>('MEDIUM');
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
          search.trim() ? `/inspections?search=${encodeURIComponent(search.trim())}` : '/inspections',
        ),
        api.get<SymptomGuideItem[]>('/inspections/symptoms-catalog'),
      ]);
      setFarms(farmList);
      setZones(zoneList);
      setTrees(treeList);
      setInspections(inspList);
      setSymptomCatalog(catalog);

      if (!farmId && farmList.length > 0) {
        const fId = farmList[0].id;
        setFarmId(fId);
        const fZones = zoneList.filter((z) => z.farmId === fId);
        if (fZones.length > 0) {
          setZoneId(fZones[0].id);
          const zTrees = treeList.filter((t) => t.zoneId === fZones[0].id);
          if (zTrees.length > 0) setTreeId(zTrees[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات الملاحظات والفحوص.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredZones = zones.filter((z) => z.farmId === farmId);
  const filteredTrees = trees.filter((t) => t.farmId === farmId && (!zoneId || t.zoneId === zoneId));

  const toggleSymptom = (label: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
    if (!observationText.trim()) {
      setObservationText(label);
    }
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

      if (openCaseNow) {
        const selectedTreeObj = trees.find((t) => t.id === treeId);
        const finalTitle =
          caseTitle.trim() ||
          `${observationText.trim().slice(0, 60)}${selectedTreeObj ? ` — ${selectedTreeObj.treeCode}` : ''}`;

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
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ الملاحظة الميدانية.');
    } finally {
      setSubmitting(false);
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
              نموذج تسجيل ملاحظة ميدانية على شجرة ليمون (لا يشترط صورة أو تشخيص آلي)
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

            <div className="field">
              <label>دليل الأعراض السريع للحمضيات (اختياري — لتوحيد التوصيف الميداني):</label>
              <div className="chip-group">
                {symptomCatalog.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className={`chip${selectedSymptoms.includes(item.label) ? ' selected' : ''}`}
                    onClick={() => toggleSymptom(item.label)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {selectedGuideItems.length > 0 && (
              <div className="alert alert-info" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Info size={16} /> إرشاد فحص ميداني (مرجع استرشادي فقط وليس وصفة علاجية ملزمة):
                </div>
                {selectedGuideItems.map((g) => (
                  <div key={g.label} style={{ fontSize: 13 }}>
                    <strong>{g.label}:</strong> {g.possibleCauses} — <em>نقطة التحقق:</em> {g.fieldCheckHint}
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
                background: '#F7FBFA',
                border: '1px solid var(--border)',
                borderRadius: 10,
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

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'جارٍ الحفظ...' : openCaseNow ? 'حفظ الملاحظة وفتح الحالة' : 'حفظ الملاحظة الميدانية'}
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
                  <th>الملاحظة والأعراض</th>
                  <th>المزرعة / المنطقة / الشجرة</th>
                  <th>طريقة الفحص</th>
                  <th>الأولوية</th>
                  <th>بواسطة / التوقيت</th>
                  <th>الحالات المرتبطة</th>
                </tr>
              </thead>
              <tbody>
                {inspections.map((ins) => (
                  <tr key={ins.id}>
                    <td style={{ maxWidth: 340 }}>
                      <strong>{ins.observationText}</strong>
                      {ins.symptoms.length > 0 && (
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                          {ins.symptoms.map((s) => (
                            <span key={s} className="badge badge-muted">{s}</span>
                          ))}
                        </div>
                      )}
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
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className="badge badge-info">{ins._count?.cases ?? 0} حالة</span>
                        {(isSupervisor || isAdmin) && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => navigate(`/cases?fromInspection=${ins.id}`)}
                          >
                            <FolderPlus size={14} /> فتح حالة
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
