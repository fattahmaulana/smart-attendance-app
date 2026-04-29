import { Outlet, Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { LayoutDashboard, Users, LogOut, GraduationCap, CalendarOff, Shield } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  // User data comes from ProtectedRoute via Outlet context
  const { user } = useOutletContext<{ user: any }>() || {};

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    navigate('/login');
  };

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/students', label: 'Data Siswa', icon: Users },
    { path: '/admin/teachers', label: 'Manajemen Guru', icon: GraduationCap },
    { path: '/admin/holidays', label: 'Kalender Libur', icon: CalendarOff },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#09090B] flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-white border-r border-[#E4E4E7] flex flex-col shrink-0">
        <div className="p-8 border-b border-[#E4E4E7]">
          <h1 className="text-2xl font-bold tracking-tight text-[#09090B]">QR Presensi</h1>
          <p className="text-sm font-medium text-[#71717A] mt-1">SMA Negeri 1 Ambarawa</p>
        </div>

        {user && (
          <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#1e3a5f] flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#09090B] truncate">{user.nama || user.username}</p>
              <p className="text-[11px] text-[#71717A] font-medium">Super Admin</p>
            </div>
          </div>
        )}
        
        <nav className="flex-1 p-6 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link key={item.path} to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors duration-200 ${
                  isActive ? 'bg-[#09090B] text-white font-medium' : 'text-[#71717A] hover:bg-[#F9FAFB] hover:text-[#09090B] font-medium'
                }`}>
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-[#E4E4E7]">
          <Button variant="ghost" className="w-full justify-start gap-3 text-[#71717A] hover:text-[#09090B] hover:bg-[#F9FAFB] font-medium rounded-md" onClick={handleLogout}>
            <LogOut className="w-5 h-5" /> Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden overflow-y-auto">
        <div className="p-8 md:p-12 max-w-7xl mx-auto"><Outlet /></div>
      </main>
    </div>
  );
}
