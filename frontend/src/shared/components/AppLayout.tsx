import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  CheckSquare,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Sprout,
  Trees,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'لوحة المتابعة الرئيسية', subtitle: 'مؤشرات حية مباشرة من قاعدة بيانات PostgreSQL (W021 / W002)' },
  '/farms': { title: 'إدارة المزارع والمناطق والأشجار', subtitle: 'الهوية المكانية وسجل أشجار الليمون ورموز QR (W005)' },
  '/inspections': { title: 'الملاحظات والفحوص الميدانية', subtitle: 'تسجيل ملاحظة نصية على شجرة ليمون دون اشتراط صورة أو تشخيص آلي' },
  '/cases': { title: 'الحالات الزراعية والتوصيات والمتابعة', subtitle: 'فتح الحالات، توثيق التوصيات، مقارنة قبل/بعد، وإغلاق الحالة (W011 / W024)' },
  '/tasks': { title: 'مهام المتابعة والعمليات الزراعية', subtitle: 'إسناد المهام بمواعيد استحقاق وتوثيق التنفيذ الميداني (W012)' },
  '/reports': { title: 'التقارير والتنبيهات وسجل التدقيق', subtitle: 'لقطات تقارير ثابتة وإقرارات التنبيهات (W017 / W023)' },
  '/users': { title: 'إدارة المستخدمين وعضويات المزارع', subtitle: 'تفعيل/تعطيل الحسابات وضبط الأدوار وعزل المزارع (W003 / W007)' },
};

export const AppLayout: React.FC = () => {
  const { user, isAdmin, roleLabel, logout } = useAuth();
  const location = useLocation();

  const headerInfo = PAGE_TITLES[location.pathname] || {
    title: 'AgroCommand',
    subtitle: 'نظام إدارة ومتابعة صحة مزارع الليمون',
  };

  const navItems = [
    { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
    { to: '/farms', label: 'المزارع والأشجار', icon: Trees },
    { to: '/inspections', label: 'الملاحظات والفحوص', icon: ClipboardList },
    { to: '/cases', label: 'الحالات الزراعية', icon: AlertTriangle },
    { to: '/tasks', label: 'المهام والمتابعة', icon: CheckSquare },
    { to: '/reports', label: 'التقارير والتنبيهات', icon: FileText },
    ...(isAdmin ? [{ to: '/users', label: 'المستخدمون والصلاحيات', icon: Users }] : []),
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Sprout size={22} />
          </div>
          <div>
            <div className="brand-title">AgroCommand</div>
            <div className="brand-subtitle">متابعة صحة مزارع الليمون</div>
          </div>
        </div>

        <div className="nav-section-label">القائمة الرئيسية</div>
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-pill-name">{user?.fullName}</div>
            <div className="user-pill-role">{roleLabel}</div>
            {user && user.memberships.length > 0 && (
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>
                {user.memberships.map((m) => m.farmName).join(' • ')}
              </div>
            )}
          </div>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            <LogOut size={16} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 className="topbar-title">{headerInfo.title}</h1>
            <div className="topbar-subtitle">{headerInfo.subtitle}</div>
          </div>
          <span className="badge badge-success">نسخة مقرر هندسة البرمجيات · Web MVP</span>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
