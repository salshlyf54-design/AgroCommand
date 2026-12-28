import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardPlus,
  RefreshCw,
  Trees,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api, ApiError } from '../../services/api';
import {
  CaseStatusBadge,
  formatDateAr,
  formatDateOnlyAr,
  OutcomeBadge,
  PriorityBadge,
  TaskStatusBadge,
} from '../../shared/components/StatusBadge';
import { DashboardSummary, FarmSummary } from '../../types/domain';

export const DashboardPage: React.FC = () => {
  const { isAdmin, isSupervisor } = useAuth();
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (farmId = selectedFarmId) => {
    setLoading(true);
    setError('');
    try {
      const [farmList, dash] = await Promise.all([
        api.get<FarmSummary[]>('/farms'),
        api.get<DashboardSummary>(
          farmId ? `/dashboard/summary?farmId=${encodeURIComponent(farmId)}` : '/dashboard/summary',
        ),
      ]);
      setFarms(farmList);
      setSummary(dash);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل بيانات لوحة التحكم.');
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

  const m = summary?.metrics;

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 260 }}
            value={selectedFarmId}
            onChange={(e) => handleFarmChange(e.target.value)}
          >
            <option value="">جميع المزارع المخوّلة ({farms.length})</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} — {f.location}
              </option>
            ))}
          </select>

          <button type="button" className="btn btn-secondary" onClick={() => loadData()}>
            <RefreshCw size={15} />
            تحديث فوري
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(isSupervisor || isAdmin) && (
            <Link to="/inspections" className="btn btn-primary">
              <ClipboardPlus size={16} />
              تسجيل ملاحظة على شجرة
            </Link>
          )}
          <Link to="/cases" className="btn btn-secondary">
            متابعة الحالات
          </Link>
          <Link to="/reports" className="btn btn-secondary">
            التقارير والتنبيهات
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && !summary ? (
        <div className="card empty-state">جارٍ احتساب المؤشرات الحية من قاعدة بيانات PostgreSQL...</div>
      ) : (
        m && (
          <>
            <div className="kpi-grid">
              {isAdmin && m.totalRegisteredUsers !== null && (
                <div className="kpi-card">
                  <div className="kpi-label">
                    <span>إجمالي المستخدمين</span>
                    <Users size={18} color="#1B8244" />
                  </div>
                  <div className="kpi-value">{m.totalRegisteredUsers}</div>
                  <div className="kpi-hint">الحسابات المسجلة في النظام</div>
                </div>
              )}

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>الأشجار المفحوصة وتغطية الفحص</span>
                  <Trees size={18} color="#1B8244" />
                </div>
                <div className="kpi-value">
                  {m.inspectedTreesCount} / {m.totalTrees}
                </div>
                <div className="kpi-hint">
                  نسبة التغطية: <strong>{m.inspectionCoveragePercent}%</strong> · {m.totalInspections} ملاحظة/فحص
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>الحالات المفتوحة</span>
                  <AlertTriangle size={18} color="#E88718" />
                </div>
                <div className="kpi-value" style={{ color: m.openCasesCount > 0 ? '#B45F06' : '#0F6A38' }}>
                  {m.openCasesCount}
                </div>
                <div className="kpi-hint">
                  مغلقة بسجل متابعة محفوظ: <strong>{m.closedCasesCount}</strong> (الإجمالي: {m.totalCasesCount})
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>مهام المتابعة</span>
                  <CheckCircle2 size={18} color="#0E8B69" />
                </div>
                <div className="kpi-value">
                  {m.completedTasksCount} / {m.totalTasksCount}
                </div>
                <div className="kpi-hint">
                  مهام متأخرة: <strong style={{ color: m.overdueTasksCount > 0 ? '#DB4141' : 'inherit' }}>{m.overdueTasksCount}</strong>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>تنبيهات غير مقروءة</span>
                  <Bell size={18} color="#DB4141" />
                </div>
                <div className="kpi-value">{m.unreadAlertsCount}</div>
                <div className="kpi-hint">
                  المزارع: {m.totalFarms} · المناطق الزراعية: {m.totalZones}
                </div>
              </div>
            </div>

            <div className="two-col-grid">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">أحدث الحالات الزراعية ونتائج المتابعة</div>
                  <Link to="/cases" className="btn btn-secondary btn-sm">
                    عرض الكل
                  </Link>
                </div>

                {summary.recentCases.length === 0 ? (
                  <div className="empty-state">لا توجد حالات مسجلة ضمن هذا النطاق بعد.</div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>الحالة</th>
                          <th>الشجرة / المربع</th>
                          <th>الأولوية</th>
                          <th>حالة المتابعة</th>
                          <th>المهام / المراجعة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.recentCases.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <strong>{c.caseCode}</strong>
                              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{c.title}</div>
                              {c.inspection && (
                                <div style={{ fontSize: 11.5, color: '#0E8B69', marginTop: 2 }}>
                                  ملاحظة: {c.inspection.observationText.slice(0, 70)}
                                </div>
                              )}
                            </td>
                            <td>
                              <div>{c.tree?.treeCode || 'على مستوى المنطقة'}</div>
                              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                {c.zone.code} · {c.farm.name}
                              </div>
                            </td>
                            <td>
                              <PriorityBadge priority={c.priority} />
                            </td>
                            <td>
                              <CaseStatusBadge status={c.followUpStatus} />
                              {c.closeReason && (
                                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
                                  {c.closeReason}
                                </div>
                              )}
                            </td>
                            <td>
                              <div>{c.tasks.length} مهمة</div>
                              {c.followUps[0] && (
                                <div style={{ marginTop: 4 }}>
                                  <OutcomeBadge outcome={c.followUps[0].outcome} />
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

              <div className="card">
                <div className="card-header">
                  <div className="card-title">مهام المتابعة ومواعيدها</div>
                  <Link to="/tasks" className="btn btn-secondary btn-sm">
                    إدارة المهام
                  </Link>
                </div>

                {summary.recentTasks.length === 0 ? (
                  <div className="empty-state">لا توجد مهام متابعة مسندة حاليًا.</div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>المهمة</th>
                          <th>المسؤول</th>
                          <th>الموعد</th>
                          <th>الحالة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.recentTasks.map((t) => (
                          <tr key={t.id}>
                            <td>
                              <strong>{t.title}</strong>
                              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                {t.case?.caseCode} {t.case?.tree ? `· ${t.case.tree.treeCode}` : ''}
                              </div>
                            </td>
                            <td>{t.assignee.fullName}</td>
                            <td>{formatDateOnlyAr(t.dueDate)}</td>
                            <td>
                              <TaskStatusBadge status={t.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="two-col-grid">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">ملخص المناطق الزراعية وتغطيتها</div>
                </div>
                {summary.zonesBreakdown.length === 0 ? (
                  <div className="empty-state">لا توجد مناطق مسجلة.</div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>الرمز</th>
                          <th>المنطقة / المزرعة</th>
                          <th>الأشجار</th>
                          <th>الملاحظات</th>
                          <th>حالات مفتوحة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.zonesBreakdown.map((z) => (
                          <tr key={z.id}>
                            <td><strong>{z.code}</strong></td>
                            <td>
                              <div>{z.name}</div>
                              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{z.farmName}</div>
                            </td>
                            <td>{z.treesCount}</td>
                            <td>{z.inspectionsCount}</td>
                            <td>
                              <span className={`badge ${z.openCasesCount > 0 ? 'badge-warning' : 'badge-success'}`}>
                                {z.openCasesCount}
                              </span>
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
                    <Activity size={17} />
                    الأنشطة الحديثة (سجل التدقيق الحي)
                  </div>
                </div>
                {summary.recentActivities.length === 0 ? (
                  <div className="empty-state">لا توجد أنشطة حديثة بعد.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {summary.recentActivities.map((act) => (
                      <div
                        key={act.id}
                        style={{
                          padding: '10px 12px',
                          background: '#F8FCFA',
                          borderRadius: 10,
                          border: '1px solid #E5F0EC',
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                            {act.action} — <span style={{ color: 'var(--primary)' }}>{act.resourceType}</span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                            بواسطة: {act.actor.fullName} {act.farm ? `· ${act.farm.name}` : ''}
                          </div>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                          {formatDateAr(act.createdAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
};
