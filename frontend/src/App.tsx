import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage').then(({ HomePage }) => ({ default: HomePage })));
const HostelsPage = lazy(() => import('./pages/HostelsPage').then(({ HostelsPage }) => ({ default: HostelsPage })));
const HostelDetailsPage = lazy(() =>
  import('./pages/HostelDetailsPage').then(({ HostelDetailsPage }) => ({ default: HostelDetailsPage }))
);
const LoginPage = lazy(() => import('./pages/LoginPage').then(({ LoginPage }) => ({ default: LoginPage })));
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then(({ ForgotPasswordPage }) => ({ default: ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then(({ ResetPasswordPage }) => ({ default: ResetPasswordPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then(({ RegisterPage }) => ({ default: RegisterPage }))
);
const StudentDashboardPage = lazy(() =>
  import('./pages/StudentDashboardPage').then(({ StudentDashboardPage }) => ({ default: StudentDashboardPage }))
);
const HostelAdminDashboardPage = lazy(() =>
  import('./pages/HostelAdminDashboardPage').then(({ HostelAdminDashboardPage }) => ({
    default: HostelAdminDashboardPage,
  }))
);
const SuperAdminDashboardPage = lazy(() =>
  import('./pages/SuperAdminDashboardPage').then(({ SuperAdminDashboardPage }) => ({
    default: SuperAdminDashboardPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then(({ ProfilePage }) => ({ default: ProfilePage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then(({ NotFoundPage }) => ({ default: NotFoundPage }))
);

export const App: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar />

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex items-center justify-center" role="status">
              Loading page…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/hostels" element={<HostelsPage />} />
            <Route path="/hostels/:id" element={<HostelDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/bookings"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hostel-admin"
              element={
                <ProtectedRoute allowedRoles={['hosteladmin']}>
                  <HostelAdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hostel-admin/bookings"
              element={
                <ProtectedRoute allowedRoles={['hosteladmin']}>
                  <HostelAdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['superadmin']}>
                  <SuperAdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/hostels"
              element={
                <ProtectedRoute allowedRoles={['superadmin']}>
                  <SuperAdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['student', 'hosteladmin', 'superadmin']}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      <Analytics />
      <SpeedInsights />
    </div>
  );
};

export default App;
