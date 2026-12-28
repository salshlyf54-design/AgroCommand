import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Sprout } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر الاتصال بالخادم، يرجى المحاولة لاحقًا.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-hero">
          <div
            style={{
              width: 56,
              height: 56,
              margin: '0 auto 12px',
              borderRadius: 16,
              background: 'rgba(255,255,255,0.18)',
              display: 'grid',
              placeItems: 'center',
              color: '#FFE166',
            }}
          >
            <Sprout size={30} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>AgroCommand</h1>
          <p style={{ fontSize: 13.5, opacity: 0.92 }}>
            بوابة الويب لمتابعة صحة مزارع الليمون · دخول آمن عبر JWT (W001)
          </p>
        </div>

        <div className="login-body">
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="email">
                <Mail size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
                البريد الإلكتروني
              </label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="example@agrocommand.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">
                <Lock size={14} style={{ verticalAlign: 'middle', marginLeft: 5 }} />
                كلمة المرور
              </label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
              disabled={submitting}
            >
              {submitting ? 'جارٍ التحقق من البيانات...' : 'تسجيل الدخول'}
            </button>
          </form>

          <p style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', marginTop: 12 }}>
            تُحدَّد المزارع والصلاحيات من الخادم وفق عضوية الحساب (مدير / مشرف / مالك).
          </p>

          <div className="demo-accounts">
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>
              حسابات الاختبار المهيّأة في قاعدة البيانات (تعبئة سريعة للتجربة):
            </div>
            <div className="demo-grid">
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('supervisor.north@agrocommand.local', 'Super@123')}
              >
                <strong>مشرف الشمالية</strong>
                <div style={{ color: 'var(--muted)', fontSize: 11 }}>supervisor.north@...</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('owner.north@agrocommand.local', 'Owner@123')}
              >
                <strong>مالك الشمالية</strong>
                <div style={{ color: 'var(--muted)', fontSize: 11 }}>owner.north@...</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('admin@agrocommand.local', 'Admin@123')}
              >
                <strong>مدير النظام</strong>
                <div style={{ color: 'var(--muted)', fontSize: 11 }}>admin@...</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('owner.valley@agrocommand.local', 'Owner@123')}
              >
                <strong>مالك الوادي (للعزل)</strong>
                <div style={{ color: 'var(--muted)', fontSize: 11 }}>owner.valley@...</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
