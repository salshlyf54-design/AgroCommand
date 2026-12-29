import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  Bot,
  CheckSquare,
  ClipboardList,
  Droplets,
  FileText,
  LayoutDashboard,
  LogOut,
  Map,
  Radar,
  Trees,
  Users,
  Wifi,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'لوحة التحكم والمتابعة',
    subtitle: 'مؤشرات حية مباشرة من PostgreSQL · متابعة صحة مزارع الليمون',
  },
  '/farms': {
    title: 'المزارع والقطاعات والأشجار',
    subtitle: 'الهوية المكانية، المربعات الزراعية، وسجل أشجار الليمون ورموز QR',
  },
  '/zones': {
    title: 'تحليل القطاعات والمناطق الزراعية',
    subtitle: 'خريطة توزيع صحة الأشجار، قراءات التربة، الأدلة البصرية، والتوصيات والمتابعة',
  },
  '/sensors': {
    title: 'حساسات التربة والطقس وإرشاد الري (FAO 56)',
    subtitle: 'رصد رطوبة التربة ودرجة الحموضة pH والملوحة EC وNPK وتوجيه قرارات الري المفسّرة',
  },
  '/drones': {
    title: 'مهام الطيران والمسح الجوي بالدرون',
    subtitle: 'تخطيط المهام، فحص جاهزية الإقلاع (البطارية وGPS والرياح)، وربط نتائج المسح بالفحوص',
  },
  '/assistant': {
    title: 'المساعد الزراعي العربي وقاعدة المعرفة الموثّقة',
    subtitle: 'إجابات إرشادية مستندة إلى مراجع الحمضيات المعتمدة وسياق مزارعك المخوّلة فقط',
  },
  '/inspections': {
    title: 'الملاحظات والفحوص الميدانية وأطلس الأمراض',
    subtitle: 'تسجيل ملاحظة نصية على شجرة ليمون مع المرجع البصري للأعراض دون اشتراط صورة أو AI',
  },
  '/cases': {
    title: 'الحالات الزراعية والتوصيات والمتابعة',
    subtitle: 'إدارة دورة الحالة من الاشتباه حتى مقارنة قبل/بعد والإغلاق الموثّق',
  },
  '/tasks': {
    title: 'المهام الميدانية والعمليات الزراعية',
    subtitle: 'إسناد المهام بمواعيد استحقاق وتوثيق الري والتسميد والتقليم',
  },
  '/reports': {
    title: 'التقارير الثابتة والتنبيهات',
    subtitle: 'إصدار تقارير مباشرة من قاعدة البيانات والإقرار بالتنبيهات',
  },
  '/users': {
    title: 'إدارة المستخدمين وصلاحيات المزارع',
    subtitle: 'تفعيل/تعطيل الحسابات وضبط العضويات وعزل البيانات (مدير النظام)',
  },
};

export const AppLayout: React.FC = () => {
  const { user, isAdmin, roleLabel, logout } = useAuth();
  const location = useLocation();
  const [unreadAlerts, setUnreadAlerts] = useState<number>(0);
  const [systemHealthy, setSystemHealthy] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get<{ database: string }>('/health'),
      api.get<Array<{ status: string }>>('/reports/alerts/list'),
    ]).then(([healthRes, alertsRes]) => {
      if (!active) return;
      if (healthRes.status === 'fulfilled') {
        setSystemHealthy(healthRes.value.database === 'connected');
      } else {
        setSystemHealthy(false);
      }
      if (alertsRes.status === 'fulfilled') {
        setUnreadAlerts(alertsRes.value.filter((a) => a.status === 'UNREAD').length);
      }
    });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const basePath = location.pathname.startsWith('/zones') ? '/zones' : location.pathname;
  const headerInfo = PAGE_TITLES[basePath] || {
    title: 'AgroCommand',
    subtitle: 'المنصة الذكية لمراقبة صحة مزارع الليمون',
  };

  const navItems = [
    { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
    { to: '/farms', label: 'المزارع والأشجار', icon: Trees },
    { to: '/zones', label: 'تحليل القطاعات', icon: Map },
    { to: '/sensors', label: 'الحساسات والري', icon: Droplets },
    { to: '/drones', label: 'مهام الطيران (الدرون)', icon: Radar },
    { to: '/inspections', label: 'الملاحظات والصور', icon: ClipboardList },
    { to: '/cases', label: 'الحالات الزراعية', icon: AlertTriangle },
    { to: '/tasks', label: 'المهام والعمليات', icon: CheckSquare },
    { to: '/assistant', label: 'المساعد والمعرفة', icon: Bot },
    {
      to: '/reports',
      label: 'التنبيهات والتقارير',
      icon: unreadAlerts > 0 ? Bell : FileText,
      badge: unreadAlerts,
    },
    ...(isAdmin ? [{ to: '/users', label: 'المستخدمون والصلاحيات', icon: Users }] : []),
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo-wrap">
            <img src="/images/agrocommand-logo.png" alt="AgroCommand" />
          </div>
          <div>
            <div className="brand-title">
              Agro<span>Command</span>
            </div>
            <div className="brand-subtitle">مراقبة مزارع الليمون</div>
          </div>
        </div>

        <div className="nav-section-label">التنقل التشغيلي</div>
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
                <span className="nav-link-inner">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="nav-badge">{item.badge}</span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-status-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              className="status-dot"
              style={{
                background: systemHealthy ? '#5EE173' : '#EF4444',
                boxShadow: systemHealthy
                  ? '0 0 0 4px rgba(94,225,115,0.22)'
                  : '0 0 0 4px rgba(239,68,68,0.25)',
              }}
            />
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#FFFFFF' }}>
                {systemHealthy ? 'جميع الأنظمة متصلة' : 'انقطاع الاتصال بالخادم'}
              </div>
              <div style={{ fontSize: 10.5, color: 'rgba(234,244,238,0.65)' }}>
                PostgreSQL · NestJS · JWT
              </div>
            </div>
          </div>
          <Wifi size={16} color={systemHealthy ? '#8DE06C' : '#F87171'} />
        </div>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-pill-name">{user?.fullName}</div>
            <div className="user-pill-role">{roleLabel}</div>
            {user && user.memberships.length > 0 && (
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', marginTop: 3 }}>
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
        {location.pathname !== '/' && (
          <header className="topbar">
            <div>
              <h1 className="topbar-title">{headerInfo.title}</h1>
              <div className="topbar-subtitle">{headerInfo.subtitle}</div>
            </div>
            <span className="badge badge-success">
              <Activity size={13} /> بيانات حية من PostgreSQL
            </span>
          </header>
        )}

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
