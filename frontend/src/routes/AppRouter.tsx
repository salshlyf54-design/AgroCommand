import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AppLayout } from '../shared/components/AppLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { FarmsPage } from '../features/farms/FarmsPage';
import { ZoneAnalysisPage } from '../features/zones/ZoneAnalysisPage';
import { SensorsPage } from '../features/sensors/SensorsPage';
import { DronesPage } from '../features/drones/DronesPage';
import { AssistantPage } from '../features/assistant/AssistantPage';
import { InspectionsPage } from '../features/inspections/InspectionsPage';
import { CasesPage } from '../features/cases/CasesPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { UsersPage } from '../features/users/UsersPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 700,
          color: '#0F6A38',
        }}
      >
        جارٍ التحقق من الجلسة...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="farms" element={<FarmsPage />} />
          <Route path="zones" element={<ZoneAnalysisPage />} />
          <Route path="zones/:zoneId" element={<ZoneAnalysisPage />} />
          <Route path="sensors" element={<SensorsPage />} />
          <Route path="drones" element={<DronesPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="inspections" element={<InspectionsPage />} />
          <Route path="cases" element={<CasesPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route
            path="users"
            element={
              <ProtectedRoute requireAdmin>
                <UsersPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
