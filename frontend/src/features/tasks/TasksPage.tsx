import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr, formatDateOnlyAr, TaskStatusBadge } from '../../shared/components/StatusBadge';
import { CaseRecord, FarmSummary, OperationType, TaskRecord, TaskStatus, ZoneRecord } from '../../types/domain';

export const TasksPage: React.FC = () => {
  const { isAdmin, isSupervisor } = useAuth();
  const [tab, setTab] = useState<'tasks' | 'operations'>('tasks');
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [operations, setOperations] = useState<any[]>([]);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [zones, setZones] = useState<ZoneRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    caseId: '',
    title: '',
    instructions: '',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  });

  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opForm, setOpForm] = useState({
    farmId: '',
    zoneId: '',
    operationType: 'IRRIGATION' as OperationType,
    quantity: '',
    unit: 'لتر',
    notes: '',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const qStr = qs.toString() ? `?${qs.toString()}` : '';

      const [tList, opList, cList, fList, zList] = await Promise.all([
        api.get<TaskRecord[]>(`/tasks${qStr}`),
        api.get<any[]>('/tasks/operations/list'),
        api.get<CaseRecord[]>('/cases'),
        api.get<FarmSummary[]>('/farms'),
        api.get<ZoneRecord[]>('/zones'),
      ]);
      setTasks(tList);
      setOperations(opList);
      setCases(cList);
      setFarms(fList);
      setZones(zList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المهام والعمليات.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/tasks', {
        caseId: taskForm.caseId,
        title: taskForm.title,
        instructions: taskForm.instructions || undefined,
        dueDate: new Date(taskForm.dueDate).toISOString(),
      });
      setSuccess('تم إنشاء وإسناد مهمة المتابعة بنجاح.');
      setTaskModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إنشاء المهمة.');
    }
  };

  const handleStatusChange = async (task: TaskRecord, status: TaskStatus) => {
    let completionNotes: string | undefined;
    if (status === 'DONE') {
      completionNotes = window.prompt('أدخل ملاحظة توثيق التنفيذ (اختياري):', 'تم تنفيذ الإجراء ميدانيًا بنجاح.') || undefined;
    }
    try {
      await api.patch(`/tasks/${task.id}`, { status, completionNotes });
      setSuccess('تم تحديث حالة المهمة.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحديث المهمة.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('هل تريد حذف هذه المهمة؟')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setSuccess('تم حذف المهمة.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حذف المهمة.');
    }
  };

  const handleCreateOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/tasks/operations', {
        farmId: opForm.farmId,
        zoneId: opForm.zoneId,
        operationType: opForm.operationType,
        quantity: opForm.quantity ? Number(opForm.quantity) : undefined,
        unit: opForm.unit || undefined,
        notes: opForm.notes || undefined,
      });
      setSuccess('تم تسجيل العملية الزراعية بنجاح.');
      setOpModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تسجيل العملية الزراعية.');
    }
  };

  const OP_LABELS: Record<string, string> = {
    IRRIGATION: 'ري',
    FERTILIZATION: 'تسميد',
    PRUNING: 'تقليم',
    TREATMENT: 'معالجة زراعية',
    OTHER: 'أخرى',
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button type="button" className={`tab-btn${tab === 'tasks' ? ' active' : ''}`} onClick={() => setTab('tasks')}>
          مهام المتابعة ({tasks.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'operations' ? ' active' : ''}`} onClick={() => setTab('operations')}>
          سجل العمليات الزراعية المنفّذة ({operations.length})
        </button>
      </div>

      {tab === 'tasks' ? (
        <>
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input className="input" style={{ width: 240 }} placeholder="بحث بالمهمة أو المسؤول..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadAll()} />
              <select className="select" style={{ width: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">كل الحالات</option>
                <option value="PENDING">مفتوحة</option>
                <option value="IN_PROGRESS">قيد التنفيذ</option>
                <option value="DONE">مكتملة</option>
              </select>
              <button type="button" className="btn btn-secondary" onClick={loadAll}><Search size={15} /></button>
            </div>

            {(isSupervisor || isAdmin) && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setTaskForm({
                    caseId: cases[0]?.id || '',
                    title: '',
                    instructions: '',
                    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
                  });
                  setTaskModalOpen(true);
                }}
              >
                <Plus size={16} /> إنشاء وإسناد مهمة (W012)
              </button>
            )}
          </div>

          <div className="card">
            {loading ? (
              <div className="empty-state">جارٍ التحميل...</div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">لا توجد مهام مسندة.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>المهمة</th>
                      <th>الحالة والشجرة</th>
                      <th>المسؤول</th>
                      <th>الموعد المستهدف</th>
                      <th>الحالة</th>
                      <th>إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <strong>{t.taskCode}</strong> — {t.title}
                          {t.completionNotes && (
                            <div style={{ fontSize: 12, color: '#0F6A38' }}>توثيق التنفيذ: {t.completionNotes}</div>
                          )}
                        </td>
                        <td>
                          <div>{t.case?.caseCode} — {t.case?.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.farm?.name}</div>
                        </td>
                        <td>{t.assignee.fullName}</td>
                        <td>{formatDateOnlyAr(t.dueDate)}</td>
                        <td><TaskStatusBadge status={t.status} /></td>
                        <td>
                          {(isSupervisor || isAdmin) && (
                            <div style={{ display: 'flex', gap: 6 }}>
                              {t.status === 'PENDING' && (
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleStatusChange(t, 'IN_PROGRESS')}>
                                  <Play size={13} /> بدء
                                </button>
                              )}
                              {t.status !== 'DONE' && (
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleStatusChange(t, 'DONE')}>
                                  <CheckCircle2 size={13} /> إنجاز
                                </button>
                              )}
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(t.id)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
            {(isSupervisor || isAdmin) && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const fId = farms[0]?.id || '';
                  const zId = zones.find((z) => z.farmId === fId)?.id || '';
                  setOpForm({ farmId: fId, zoneId: zId, operationType: 'IRRIGATION', quantity: '', unit: 'لتر', notes: '' });
                  setOpModalOpen(true);
                }}
              >
                <Plus size={16} /> تسجيل عملية زراعية
              </button>
            )}
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>العملية</th>
                    <th>المزرعة / المنطقة</th>
                    <th>الكمية</th>
                    <th>المنفّذ</th>
                    <th>التوقيت</th>
                    <th>ملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {operations.map((op) => (
                    <tr key={op.id}>
                      <td><strong>{OP_LABELS[op.operationType] || op.operationType}</strong></td>
                      <td>{op.farm.name} · {op.zone.code}</td>
                      <td>{op.quantity ? `${op.quantity} ${op.unit || ''}` : '—'}</td>
                      <td>{op.executor.fullName}</td>
                      <td>{formatDateAr(op.executedAt)}</td>
                      <td>{op.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal open={taskModalOpen} title="إنشاء وإسناد مهمة متابعة (W012)" onClose={() => setTaskModalOpen(false)}>
        <form onSubmit={handleCreateTask}>
          <div className="field">
            <label>الحالة الزراعية المرتبطة *</label>
            <select className="select" required value={taskForm.caseId} onChange={(e) => setTaskForm({ ...taskForm, caseId: e.target.value })}>
              <option value="">اختر الحالة...</option>
              {cases.map((c) => <option key={c.id} value={c.id}>{c.caseCode} — {c.title}</option>)}
            </select>
          </div>
          <div className="field">
            <label>عنوان المهمة *</label>
            <input className="input" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </div>
          <div className="field">
            <label>موعد الاستحقاق *</label>
            <input className="input" type="date" required value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
          </div>
          <div className="field">
            <label>تعليمات التنفيذ</label>
            <textarea className="textarea" value={taskForm.instructions} onChange={(e) => setTaskForm({ ...taskForm, instructions: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">حفظ المهمة</button>
        </form>
      </Modal>

      <Modal open={opModalOpen} title="تسجيل عملية زراعية منفّذة" onClose={() => setOpModalOpen(false)}>
        <form onSubmit={handleCreateOperation}>
          <div className="form-grid">
            <div className="field">
              <label>المزرعة *</label>
              <select className="select" required value={opForm.farmId} onChange={(e) => setOpForm({ ...opForm, farmId: e.target.value, zoneId: zones.find((z) => z.farmId === e.target.value)?.id || '' })}>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>المنطقة *</label>
              <select className="select" required value={opForm.zoneId} onChange={(e) => setOpForm({ ...opForm, zoneId: e.target.value })}>
                {zones.filter((z) => z.farmId === opForm.farmId).map((z) => <option key={z.id} value={z.id}>{z.code} — {z.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>نوع العملية</label>
              <select className="select" value={opForm.operationType} onChange={(e) => setOpForm({ ...opForm, operationType: e.target.value as OperationType })}>
                <option value="IRRIGATION">ري</option>
                <option value="FERTILIZATION">تسميد</option>
                <option value="PRUNING">تقليم</option>
                <option value="TREATMENT">معالجة زراعية</option>
                <option value="OTHER">أخرى</option>
              </select>
            </div>
            <div className="field">
              <label>الكمية</label>
              <input className="input" type="number" step="0.1" value={opForm.quantity} onChange={(e) => setOpForm({ ...opForm, quantity: e.target.value })} />
            </div>
            <div className="field">
              <label>الوحدة</label>
              <input className="input" value={opForm.unit} onChange={(e) => setOpForm({ ...opForm, unit: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>ملاحظات التنفيذ</label>
            <textarea className="textarea" value={opForm.notes} onChange={(e) => setOpForm({ ...opForm, notes: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">تسجيل العملية</button>
        </form>
      </Modal>
    </div>
  );
};
