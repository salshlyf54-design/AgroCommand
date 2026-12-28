import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, FilePlus } from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr, PriorityBadge } from '../../shared/components/StatusBadge';
import { AlertRecord, FarmSummary, ReportRecord } from '../../types/domain';

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ farmId: '', title: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [repList, alertList, farmList] = await Promise.all([
        api.get<ReportRecord[]>('/reports'),
        api.get<AlertRecord[]>('/reports/alerts/list'),
        api.get<FarmSummary[]>('/farms'),
      ]);
      setReports(repList);
      setAlerts(alertList);
      setFarms(farmList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل التقارير والتنبيهات.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const created = await api.post<ReportRecord>('/reports', reportForm);
      setSuccess(`تم إنشاء نسخة التقرير الثابتة ${created.reportCode} مباشرة من بيانات PostgreSQL.`);
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إنشاء التقرير.');
    }
  };

  const handleAcknowledge = async (id: string) => {
    try {
      await api.patch(`/reports/alerts/${id}/acknowledge`);
      setSuccess('تم توثيق الإقرار بالاطلاع على التنبيه.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر الإقرار بالتنبيه.');
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="card-header">
          <div className="card-title">سجل التقارير الثابتة للمزارع ({reports.length})</div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setReportForm({ farmId: farms[0]?.id || '', title: 'تقرير متابعة صحة مزرعة الليمون' });
              setCreateOpen(true);
            }}
          >
            <FilePlus size={16} /> إصدار تقرير جديد من قاعدة البيانات
          </button>
        </div>

        {loading ? (
          <div className="empty-state">جارٍ التحميل...</div>
        ) : reports.length === 0 ? (
          <div className="empty-state">لا توجد تقارير صادرة بعد.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>رقم التقرير</th>
                  <th>العنوان</th>
                  <th>المزرعة</th>
                  <th>أنشئ بواسطة</th>
                  <th>تاريخ الإصدار</th>
                  <th>عرض</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.reportCode}</strong> (v{r.version})</td>
                    <td>{r.title}</td>
                    <td>{r.farm.name}</td>
                    <td>{r.createdBy.fullName}</td>
                    <td>{formatDateAr(r.createdAt)}</td>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedReport(r)}>
                        <Eye size={14} /> معاينة اللقطة
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Bell size={18} color="#E88718" />
            التنبيهات ({alerts.length})
          </div>
        </div>
        {alerts.length === 0 ? (
          <div className="empty-state">لا توجد تنبيهات نشطة.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>التنبيه</th>
                  <th>المزرعة</th>
                  <th>الأولوية</th>
                  <th>الحالة</th>
                  <th>التوقيت</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.title}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.reason}</div>
                    </td>
                    <td>{a.farm.name}</td>
                    <td><PriorityBadge priority={a.priority} /></td>
                    <td>
                      <span className={`badge ${a.status === 'ACKNOWLEDGED' ? 'badge-success' : 'badge-warning'}`}>
                        {a.status === 'ACKNOWLEDGED' ? 'تم الاطلاع' : 'غير مقروء'}
                      </span>
                    </td>
                    <td>{formatDateAr(a.createdAt)}</td>
                    <td>
                      {a.status === 'UNREAD' ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAcknowledge(a.id)}>
                          <Check size={14} /> إقرار بالاطلاع
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{a.acknowledgedBy?.fullName || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={createOpen} title="إصدار تقرير جديد محفوظ في قاعدة البيانات" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleGenerateReport}>
          <div className="field">
            <label>المزرعة *</label>
            <select className="select" required value={reportForm.farmId} onChange={(e) => setReportForm({ ...reportForm, farmId: e.target.value })}>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>عنوان التقرير *</label>
            <input className="input" required value={reportForm.title} onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">توليد وحفظ التقرير</button>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedReport)}
        title={selectedReport ? `${selectedReport.reportCode} — ${selectedReport.title}` : ''}
        onClose={() => setSelectedReport(null)}
      >
        {selectedReport && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              المزرعة: <strong>{selectedReport.farm.name}</strong> ({selectedReport.farm.location}) · تاريخ الإصدار: {formatDateAr(selectedReport.createdAt)}
            </div>
            <div className="kpi-grid" style={{ marginBottom: 4 }}>
              <div className="kpi-card">
                <div className="kpi-label">الأشجار</div>
                <div className="kpi-value">{selectedReport.snapshotJson.totalTrees ?? '—'}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">حالات مفتوحة</div>
                <div className="kpi-value">{selectedReport.snapshotJson.openCases ?? '—'}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">حالات مغلقة</div>
                <div className="kpi-value">{selectedReport.snapshotJson.closedCases ?? '—'}</div>
              </div>
            </div>
            {Array.isArray(selectedReport.snapshotJson.casesSummary) && (
              <div>
                <h4 style={{ marginBottom: 6 }}>ملخص الحالات في هذه النسخة</h4>
                {selectedReport.snapshotJson.casesSummary.map((cs: any, idx: number) => (
                  <div key={idx} style={{ padding: 8, background: '#F7FBFA', borderRadius: 8, marginBottom: 6, fontSize: 13 }}>
                    <strong>{cs.caseCode}</strong>: {cs.title} ({cs.followUpStatus}) {cs.treeCode ? `· ${cs.treeCode}` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
