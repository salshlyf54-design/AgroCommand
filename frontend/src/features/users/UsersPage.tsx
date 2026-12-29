import React, { useEffect, useState } from 'react';
import { Link2, Shield, UserPlus } from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { Modal } from '../../shared/components/Modal';
import { FarmRole, FarmSummary, SystemRole, UserRecord } from '../../types/domain';

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    systemRole: 'USER' as SystemRole,
  });

  const [memberUser, setMemberUser] = useState<UserRecord | null>(null);
  const [memberForm, setMemberForm] = useState({
    farmId: '',
    role: 'SUPERVISOR' as FarmRole,
    status: 'ACTIVE' as 'ACTIVE' | 'REVOKED',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [uList, fList] = await Promise.all([
        api.get<UserRecord[]>('/users'),
        api.get<FarmSummary[]>('/farms'),
      ]);
      setUsers(uList);
      setFarms(fList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المستخدمين.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/users', createForm);
      setSuccess('تم إنشاء حساب المستخدم وتشفير كلمة المرور بنجاح.');
      setCreateOpen(false);
      setCreateForm({ fullName: '', email: '', password: '', phone: '', systemRole: 'USER' });
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر إنشاء المستخدم.');
    }
  };

  const handleToggleStatus = async (user: UserRecord) => {
    const nextStatus = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    try {
      await api.patch(`/users/${user.id}/status`, { status: nextStatus });
      setSuccess(nextStatus === 'DISABLED' ? 'تم تعطيل الحساب ومنعه من تسجيل الدخول.' : 'تم تفعيل الحساب.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحديث حالة الحساب.');
    }
  };

  const handleAssignMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberUser) return;
    try {
      await api.post(`/users/${memberUser.id}/memberships`, memberForm);
      setSuccess('تم تحديث عضوية المزرعة وصلاحية الوصول بنجاح.');
      setMemberUser(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر حفظ العضوية.');
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <UserPlus size={16} /> إنشاء مستخدم جديد (W003)
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">جارٍ التحميل...</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الاسم والبريد الإلكتروني</th>
                  <th>دور النظام</th>
                  <th>عضويات المزارع</th>
                  <th>حالة الحساب</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.email}</div>
                    </td>
                    <td>
                      <span className={`badge ${u.systemRole === 'ADMIN' ? 'badge-info' : 'badge-muted'}`}>
                        <Shield size={12} /> {u.systemRole === 'ADMIN' ? 'مدير النظام' : 'مستخدم مزرعة'}
                      </span>
                    </td>
                    <td>
                      {u.memberships.length === 0 ? (
                        <span style={{ color: 'var(--muted)', fontSize: 12 }}>لا توجد عضوية</span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {u.memberships.map((m) => (
                            <span key={m.id} className={`badge ${m.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                              {m.farm.name}: {m.role === 'OWNER' ? 'مالك' : 'مشرف'} ({m.status === 'ACTIVE' ? 'فعّال' : 'ملغى'})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${u.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                        {u.status === 'ACTIVE' ? 'نشط' : 'معطّل'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setMemberUser(u);
                            setMemberForm({ farmId: farms[0]?.id || '', role: 'SUPERVISOR', status: 'ACTIVE' });
                          }}
                        >
                          <Link2 size={14} /> عضوية مزرعة
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'}`}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.status === 'ACTIVE' ? 'تعطيل' : 'تفعيل'}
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

      <Modal open={createOpen} title="إنشاء حساب مستخدم جديد" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateUser}>
          <div className="field">
            <label>الاسم الكامل *</label>
            <input className="input" required value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} />
          </div>
          <div className="field">
            <label>البريد الإلكتروني *</label>
            <input className="input" type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>كلمة المرور (6 أحرف على الأقل) *</label>
              <input className="input" type="password" minLength={6} required value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
            </div>
            <div className="field">
              <label>دور النظام</label>
              <select className="select" value={createForm.systemRole} onChange={(e) => setCreateForm({ ...createForm, systemRole: e.target.value as SystemRole })}>
                <option value="USER">مستخدم مزرعة (مالك / مشرف)</option>
                <option value="ADMIN">مدير النظام</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">حفظ المستخدم</button>
        </form>
      </Modal>

      <Modal
        open={Boolean(memberUser)}
        title={memberUser ? `إدارة عضوية المزرعة — ${memberUser.fullName}` : ''}
        onClose={() => setMemberUser(null)}
      >
        <form onSubmit={handleAssignMembership}>
          <div className="field">
            <label>المزرعة *</label>
            <select className="select" required value={memberForm.farmId} onChange={(e) => setMemberForm({ ...memberForm, farmId: e.target.value })}>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>الدور في المزرعة</label>
              <select className="select" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as FarmRole })}>
                <option value="SUPERVISOR">مشرف زراعي</option>
                <option value="OWNER">مالك مزرعة</option>
                <option value="REVIEWER">مراجع زراعي مخوّل</option>
              </select>
            </div>
            <div className="field">
              <label>حالة العضوية</label>
              <select className="select" value={memberForm.status} onChange={(e) => setMemberForm({ ...memberForm, status: e.target.value as 'ACTIVE' | 'REVOKED' })}>
                <option value="ACTIVE">فعّالة</option>
                <option value="REVOKED">ملغاة</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">حفظ العضوية</button>
        </form>
      </Modal>
    </div>
  );
};
