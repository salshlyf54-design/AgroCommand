import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, ShieldCheck, Sprout } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/api';

const PREVIEW_DISEASES = [
  { img: '/images/disease-yellowing.jpg', label: 'اصفرار الأوراق' },
  { img: '/images/disease-canker.jpg', label: 'تبقّع الحمضيات' },
  { img: '/images/disease-leafminer.jpg', label: 'صانعة الأنفاق' },
  { img: '/images/disease-healthy.jpg', label: 'نمو سليم' },
];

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
      setError(
        err instanceof ApiError
          ? err.message
          : 'تعذّر الاتصال بالخادم، يرجى المحاولة لاحقًا.',
      );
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
    <div className="login-split">
      {/* Right Pane: Crisp Login Form (W001) */}
      <div className="login-form-pane">
        <div className="login-form-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                border: '2px solid #DCE7E1',
                padding: 4,
                background: '#FFFFFF',
                boxShadow: '0 4px 14px rgba(13, 51, 33, 0.08)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <img
                src="/images/agrocommand-logo.png"
                alt="AgroCommand"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0F3523', lineHeight: 1.2 }}>
                Agro<span style={{ color: '#1B8244' }}>Command</span>
              </h1>
              <p style={{ fontSize: 13, color: '#6C8076', fontWeight: 600 }}>
                المنصة الذكية لمراقبة ومتابعة صحة مزارع الليمون
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: '#E8F6EE',
              color: '#0F6A38',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 18,
            }}
          >
            <ShieldCheck size={15} />
            دخول آمن محمي برمز JWT وعزل كامل لبيانات المزارع
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="email">
                <Mail size={14} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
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
                <Lock size={14} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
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
              style={{ width: '100%', padding: '12px 16px', marginTop: 8, fontSize: 15 }}
              disabled={submitting}
            >
              {submitting ? 'جارٍ التحقق من الهوية والصلاحيات...' : 'تسجيل الدخول إلى البوابة'}
            </button>
          </form>

          <div className="demo-accounts">
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#435B4E' }}>
              حسابات التجربة والاختبار (انقر للتعبئة السريعة):
            </div>
            <div className="demo-grid">
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('supervisor.north@agrocommand.local', 'Super@123')}
              >
                <strong style={{ color: '#0F6A38' }}>مشرف المزرعة الشمالية</strong>
                <div style={{ color: '#6C8076', fontSize: 11 }}>تسجيل ملاحظة وحالة ومتابعة</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('owner.north@agrocommand.local', 'Owner@123')}
              >
                <strong style={{ color: '#0B5D8A' }}>مالك المزرعة الشمالية</strong>
                <div style={{ color: '#6C8076', fontSize: 11 }}>لوحة المالك والتقارير والنتائج</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('admin@agrocommand.local', 'Admin@123')}
              >
                <strong style={{ color: '#142F20' }}>مدير النظام (Admin)</strong>
                <div style={{ color: '#6C8076', fontSize: 11 }}>إدارة المستخدمين والعضويات</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => fillDemo('owner.valley@agrocommand.local', 'Owner@123')}
              >
                <strong style={{ color: '#B45F06' }}>مالك الوادي (اختبار العزل)</strong>
                <div style={{ color: '#6C8076', fontSize: 11 }}>يُمنع من مزرعة الشمالية بـ 403</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                style={{ gridColumn: '1 / -1' }}
                onClick={() => fillDemo('reviewer.north@agrocommand.local', 'Review@123')}
              >
                <strong style={{ color: '#6D28D9' }}>المراجع الزراعي المخوّل (FR-45)</strong>
                <div style={{ color: '#6C8076', fontSize: 11 }}>اعتماد التوصيات ومواد قاعدة المعرفة ومراجعة الأدلة</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Left Pane: Orchard Aerial Visual & Value Showcase */}
      <div className="login-visual-pane">
        <div className="login-visual-bg" />
        <div className="login-visual-scrim" />

        <div className="login-visual-content">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(141, 224, 108, 0.2)',
              border: '1px solid rgba(141, 224, 108, 0.4)',
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
              color: '#CFF7BF',
              marginBottom: 16,
            }}
          >
            <Sprout size={15} />
            الزراعة الدقيقة والمتابعة الميدانية الموثّقة
          </div>

          <h2 style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.3, marginBottom: 10 }}>
            من ملاحظة ميدانية على شجرة ليمون إلى قرار موثّق ومتابعة مغلقة الحلقة
          </h2>
          <p style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.85)', marginBottom: 22, maxWidth: 540 }}>
            اربط كل شجرة بسجلها التاريخي ورمز QR، وسجّل الأعراض والملاحظات النصية فورًا، وتابع
            المهام ومقارنة قبل/بعد، واعرض المؤشرات الحية لمالك المزرعة مباشرة من PostgreSQL.
          </p>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 26 }}>
            {[
              'توثيق الملاحظة دون اشتراط صورة',
              'أطلس بصري لأمراض الليمون',
              'عزل تام لصلاحيات المزارع',
            ].map((item) => (
              <span
                key={item}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#EAF7EF',
                }}
              >
                <CheckCircle2 size={16} color="#8DE06C" />
                {item}
              </span>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {PREVIEW_DISEASES.map((d) => (
              <div
                key={d.label}
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.22)',
                  background: 'rgba(13, 51, 33, 0.72)',
                }}
              >
                <img
                  src={d.img}
                  alt={d.label}
                  style={{ width: '100%', height: 78, objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: '6px 8px', fontSize: 11.5, fontWeight: 700, textAlign: 'center' }}>
                  {d.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
