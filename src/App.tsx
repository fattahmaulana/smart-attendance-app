import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider } from './components/theme-provider';
import ProtectedRoute from './components/protected-route';
import ScanPage from './pages/scan';
import AdminLogin from './pages/admin/login';
import AdminDashboard from './pages/admin/dashboard';
import AdminStudents from './pages/admin/students';
import AdminTeachers from './pages/admin/teachers';
import AdminHolidays from './pages/admin/holidays';
import AdminLayout from './components/layout/admin-layout';
import GuruLayout from './components/layout/guru-layout';
import GuruDashboard from './pages/guru/dashboard';

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <BrowserRouter>
        <Toaster position="top-center" richColors />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Navigate to="/scan" replace />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/login" element={<AdminLogin />} />

          {/* Super Admin — hanya SUPER_ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="teachers" element={<AdminTeachers />} />
              <Route path="holidays" element={<AdminHolidays />} />
            </Route>
          </Route>

          {/* Guru — hanya GURU */}
          <Route element={<ProtectedRoute allowedRoles={['GURU']} />}>
            <Route path="/guru" element={<GuruLayout />}>
              <Route index element={<GuruDashboard />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
