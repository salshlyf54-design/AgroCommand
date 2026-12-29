import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Download,
  Eye,
  FilePlus,
  FileSpreadsheet,
  Mail,
  Printer,
  Send,
  Share2,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { formatDateAr, PriorityBadge } from '../../shared/components/StatusBadge';
import { AlertRecord, EmailNotificationRecord, FarmSummary, ReportRecord } from '../../types/domain';

const EMAIL_EVENT_LABELS: Record<string, string> = {
  CASE_OPENED: 'فتح حالة جديدة',
  TASK_ASSIGNED: 'إسناد مهمة متابعة',
  ALERT_ESCALATED: 'تصعيد تنبيه عاجل',
  REPORT_SHARED: 'مشاركة تقرير موثّق',
  TEST_EMAIL: 'بريد تجريبي',
};

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [emails, setEmails] = useState<EmailNotificationRecord[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<EmailNotificationRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ farmId: '', title: '' });
  const [loading, setLoading] = useState(true);
  const [sendingTestMail, setSendingTestMail] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [repList, alertList, emailList, farmList] = await Promise.all([
        api.get<ReportRecord[]>('/reports'),
        api.get<AlertRecord[]>('/reports/alerts/list'),
        api.get<EmailNotificationRecord[]>('/reports/emails/list'),
        api.get<FarmSummary[]>('/farms'),
      ]);
      setReports(repList);
      setAlerts(alertList);
      setEmails(emailList);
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

  const handleEscalate = async (id: string) => {
    try {
      await api.patch(`/reports/alerts/${id}/escalate`);
      setSuccess('تم تصعيد التنبيه إلى أولوية متابعة عاجلة وتوثيقه في سجل التدقيق (FR-19).');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تصعيد التنبيه.');
    }
  };

  const handleExportCsv = async (report: ReportRecord) => {
    try {
      const res = await api.get<{ filename: string; mimeType: string; content: string }>(
        `/reports/${report.id}/export/csv`,
      );
      const blob = new Blob([res.content], { type: res.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess(`تم تنزيل ملف البيانات ${res.filename} (CSV متوافق مع Excel العربي).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تصدير CSV.');
    }
  };

  const handleExportXlsx = async (report: ReportRecord) => {
    try {
      const blob = await api.downloadBlob(`/reports/${report.id}/export/xlsx`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.reportCode}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess(`تم تنزيل مصنّف Excel الأصلي ${report.reportCode}.xlsx (3 أوراق عمل عربية RTL).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تصدير Excel (.xlsx).');
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTestMail(true);
    setError('');
    setSuccess('');
    try {
      const sent = await api.post<EmailNotificationRecord>('/reports/emails/test', {
        farmId: farms[0]?.id,
      });
      setSuccess(`تم إرسال وتوثيق الإشعار البريدي إلى ${sent.recipientEmail} بنجاح.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إرسال البريد التجريبي.');
    } finally {
      setSendingTestMail(false);
    }
  };

  const handleShareReport = async (report: ReportRecord) => {
    try {
      const updated = await api.post<ReportRecord>(`/reports/${report.id}/share`);
      setSuccess(
        `تم توثيق إتاحة ومشاركة التقرير ${updated.reportCode} للمالك (إجمالي المشاركات: ${updated.sharedCount ?? 1}).`,
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر توثيق مشاركة التقرير.');
    }
  };

  const handlePrintPdf = (report: ReportRecord) => {
    const win = window.open('', '_blank', 'width=900,height=780');
    if (!win) return;
    const snap = report.snapshotJson || {};
    const casesRows = Array.isArray(snap.casesSummary)
      ? snap.casesSummary
          .map(
            (c: any) =>
              `<tr><td><strong>${c.caseCode}</strong></td><td>${c.title}</td><td>${c.treeCode || 'المنطقة'}</td><td>${c.priority}</td><td>${c.followUpStatus}</td></tr>`,
          )
          .join('')
      : '';

    win.document.write(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${report.reportCode} — ${report.title}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet" />
<style>
body{font-family:'Cairo',Tahoma,sans-serif;color:#142F20;padding:28px;max-width:820px;margin:0 auto;}
.head{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #1B8244;padding-bottom:14px;margin-bottom:20px;}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0;}
.kpi{border:1px solid #D5E4DC;border-radius:10px;padding:12px;background:#F6FAF8;text-align:center;}
.kpi strong{display:block;font-size:22px;color:#0F6A38;}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px;}
th,td{border:1px solid #D5E4DC;padding:8px 10px;text-align:right;}
th{background:#EAF5EE;color:#0D3522;}
.foot{margin-top:26px;font-size:12px;color:#667B70;border-top:1px solid #DCE7E1;padding-top:10px;}
</style></head><body>
<div class="head">
  <div style="display:flex;align-items:center;gap:12px">
    <img src="${window.location.origin}/images/agrocommand-logo.png" width="54" height="54" style="border-radius:50%" />
    <div>
      <h2 style="margin:0;color:#0D3522">AgroCommand — تقرير زراعي رسمي</h2>
      <div style="font-size:13px;color:#5B7165">${report.reportCode} (v${report.version}) · ${report.title}</div>
    </div>
  </div>
  <div style="text-align:left;font-size:12px;color:#5B7165">
    <div><strong>المزرعة:</strong> ${report.farm.name}</div>
    <div><strong>الموقع:</strong> ${report.farm.location}</div>
    <div><strong>تاريخ الإصدار:</strong> ${new Date(report.createdAt).toLocaleDateString('ar-YE')}</div>
  </div>
</div>
<div class="kpis">
  <div class="kpi"><span>إجمالي الأشجار</span><strong>${snap.totalTrees ?? '—'}</strong></div>
  <div class="kpi"><span>تغطية الفحص</span><strong>${snap.coveragePercent != null ? snap.coveragePercent + '%' : '—'}</strong></div>
  <div class="kpi"><span>حالات مفتوحة</span><strong>${snap.openCases ?? '—'}</strong></div>
  <div class="kpi"><span>حالات مغلقة</span><strong>${snap.closedCases ?? '—'}</strong></div>
</div>
${casesRows ? `<h3>ملخص الحالات الزراعية في هذه النسخة</h3><table><thead><tr><th>الرمز</th><th>العنوان</th><th>الشجرة</th><th>الأولوية</th><th>الحالة</th></tr></thead><tbody>${casesRows}</tbody></table>` : ''}
<div class="foot">أُنشئ بواسطة: ${report.createdBy.fullName} · نسخة ثابتة محفوظة في PostgreSQL · يُستخدم للتوثيق والمراجعة الميدانية (AgroCommand).</div>
<script>window.onload=function(){setTimeout(function(){window.print();},400);}</script>
</body></html>`);
    win.document.close();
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
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedReport(r)}>
                          <Eye size={14} /> معاينة
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePrintPdf(r)}>
                          <Printer size={14} /> PDF
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleExportXlsx(r)}>
                          <FileSpreadsheet size={14} /> Excel
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExportCsv(r)}>
                          <Download size={14} /> CSV
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleShareReport(r)}>
                          <Share2 size={14} /> مشاركة ({r.sharedCount ?? 0})
                        </button>
                      </div>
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
                      <span
                        className={`badge ${
                          a.status === 'ACKNOWLEDGED'
                            ? 'badge-success'
                            : a.status === 'ESCALATED'
                            ? 'badge-danger'
                            : 'badge-warning'
                        }`}
                      >
                        {a.status === 'ACKNOWLEDGED'
                          ? 'تم الاطلاع'
                          : a.status === 'ESCALATED'
                          ? 'تم التصعيد'
                          : 'غير مقروء'}
                      </span>
                    </td>
                    <td>{formatDateAr(a.createdAt)}</td>
                    <td>
                      {a.status !== 'ACKNOWLEDGED' ? (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAcknowledge(a.id)}>
                            <Check size={14} /> إقرار
                          </button>
                          {a.status === 'UNREAD' && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleEscalate(a.id)}>
                              <AlertTriangle size={13} /> تصعيد
                            </button>
                          )}
                        </div>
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

      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Mail size={18} color="#1B8244" />
            صندوق إشعارات البريد الإلكتروني ({emails.length})
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={sendingTestMail}
            onClick={handleSendTestEmail}
          >
            <Send size={14} /> {sendingTestMail ? 'جارٍ الإرسال...' : 'إرسال بريد تجريبي الآن'}
          </button>
        </div>
        {emails.length === 0 ? (
          <div className="empty-state">
            تُرسل الإشعارات البريدية تلقائيًا عند فتح حالة أو إسناد مهمة أو تصعيد تنبيه أو مشاركة تقرير. يمكنك الضغط على «إرسال بريد تجريبي الآن» للتجربة الفورية.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المستلم</th>
                  <th>موضوع البريد</th>
                  <th>الحدث</th>
                  <th>حالة التسليم</th>
                  <th>التوقيت</th>
                  <th>معاينة</th>
                </tr>
              </thead>
              <tbody>
                {emails.map((em) => (
                  <tr key={em.id}>
                    <td>
                      <strong>{em.recipientName || em.recipientEmail}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{em.recipientEmail}</div>
                    </td>
                    <td>{em.subject}</td>
                    <td>
                      <span className="badge badge-info">
                        {EMAIL_EVENT_LABELS[em.eventType] || em.eventType}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${em.status === 'FAILED' ? 'badge-danger' : 'badge-success'}`}>
                        {em.status === 'SENT_SMTP'
                          ? 'مُرسل عبر SMTP'
                          : em.status === 'SIMULATED_OUTBOX'
                          ? 'محفوظ في صندوق البريد'
                          : em.status}
                      </span>
                    </td>
                    <td>{formatDateAr(em.sentAt || em.createdAt)}</td>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedEmail(em)}>
                        <Eye size={14} /> عرض الرسالة
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedEmail)}
        title={selectedEmail ? selectedEmail.subject : ''}
        onClose={() => setSelectedEmail(null)}
      >
        {selectedEmail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              <strong>إلى:</strong> {selectedEmail.recipientName ? `${selectedEmail.recipientName} <${selectedEmail.recipientEmail}>` : selectedEmail.recipientEmail}
              {' · '}
              <strong>الحدث:</strong> {EMAIL_EVENT_LABELS[selectedEmail.eventType] || selectedEmail.eventType}
            </div>
            <div
              style={{
                padding: 14,
                background: '#F7FBFA',
                border: '1px solid #DCE8E1',
                borderRadius: 10,
                whiteSpace: 'pre-line',
                lineHeight: 1.8,
                fontSize: 14,
              }}
            >
              {selectedEmail.bodyText}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              معرّف الرسالة: <code>{selectedEmail.providerMessageId || selectedEmail.id}</code>
            </div>
          </div>
        )}
      </Modal>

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
