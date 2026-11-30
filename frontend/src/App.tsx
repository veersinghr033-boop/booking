import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

// Pages
import { HomePage } from './pages/HomePage';
import { HostelsPage } from './pages/HostelsPage';
import { HostelDetailsPage } from './pages/HostelDetailsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { HostelAdminDashboardPage } from './pages/HostelAdminDashboardPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

export const App: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar />

      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/hostels" element={<HostelsPage />} />
          <Route path="/hostels/:id" element={<HostelDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Student Protected Routes */}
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

          {/* Hostel Admin Protected Routes */}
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

          {/* Super Admin Protected Routes */}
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

          {/* Common Protected Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['student', 'hosteladmin', 'superadmin']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
      <Analytics />
    </div>
  );
};

export default App;
