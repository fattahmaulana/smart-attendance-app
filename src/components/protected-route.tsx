import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

interface UserPayload {
  id: string;
  username: string;
  nama: string;
  role: 'SUPER_ADMIN' | 'GURU';
}

interface ProtectedRouteProps {
  allowedRoles: ('SUPER_ADMIN' | 'GURU')[];
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthorized' | 'forbidden'>('loading');
  const [user, setUser] = useState<UserPayload | null>(null);
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;

    fetch('/api/auth/me')
      .then(res => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then(data => {
        if (cancelled) return;
        const u = data.user as UserPayload;
        setUser(u);

        if (allowedRoles.includes(u.role)) {
          setStatus('authenticated');
        } else {
          setStatus('forbidden');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('unauthorized');
      });

    return () => { cancelled = true; };
  }, [location.pathname]);

  // Loading state — centered spinner
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#71717A]" />
          <p className="text-sm text-[#71717A] font-medium">Memverifikasi akses...</p>
        </div>
      </div>
    );
  }

  // Not logged in → redirect to /login
  if (status === 'unauthorized') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Logged in but wrong role → redirect to correct dashboard
  if (status === 'forbidden' && user) {
    const redirectTo = user.role === 'SUPER_ADMIN' ? '/admin' : '/guru';
    return <Navigate to={redirectTo} replace />;
  }

  // Authenticated & authorized → render child routes
  return <Outlet context={{ user }} />;
}
