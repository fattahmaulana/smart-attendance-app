import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import {
  Users, Download, Trash2, AlertCircle, X, CheckCircle2, XCircle,
  Activity, HeartPulse, FileWarning, GraduationCap, Filter, ChevronDown,
  TrendingUp, School
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

// ── Semantic Color System ──
const COLORS = {
  hadir:   { bg: '#16a34a', light: '#f0fdf4', text: '#15803d', border: '#bbf7d0', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  izin:    { bg: '#d97706', light: '#fffbeb', text: '#b45309', border: '#fde68a', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  sakit:   { bg: '#7c3aed', light: '#f5f3ff', text: '#6d28d9', border: '#ddd6fe', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  alpa:    { bg: '#6b7280', light: '#f9fafb', text: '#4b5563', border: '#e5e7eb', badge: 'bg-gray-100 text-gray-600 border-gray-300' },
  invalid: { bg: '#dc2626', light: '#fef2f2', text: '#b91c1c', border: '#fecaca', badge: 'bg-red-50 text-red-700 border-red-200' },
};

// ── Confirm Dialog ──
function ConfirmDialog({ isOpen, onClose, onConfirm, title, description, confirmLabel = 'Hapus', isLoading = false }: any) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-sm p-6 relative"
            onClick={e => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.1 }}
              className="mx-auto w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-4"
            >
              <AlertCircle className="w-7 h-7 text-red-600" />
            </motion.div>
            <div className="text-center space-y-1.5 mb-6">
              <h2 className="text-base font-semibold text-gray-900">{title}</h2>
              <p className="text-sm text-gray-500">{description}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={isLoading} className="flex-1 rounded-xl border-gray-200">Batal</Button>
              <button
                onClick={onConfirm} disabled={isLoading}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl h-9 text-sm font-medium transition-colors disabled:opacity-60"
              >
                {isLoading ? 'Menghapus...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Animated Stat Card ──
function StatCard({ label, value, color, icon, delay = 0 }: any) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (value === 0) { setDisplayed(0); return; }
    let start = 0;
    const duration = 800;
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * value));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.23, 1, 0.32, 1] }}
      whileHover={{ y: -4, scale: 1.02 }}
      className="relative overflow-hidden bg-white rounded-2xl border border-gray-100 shadow-sm p-5 cursor-default group"
    >
      {/* Gradient orb background */}
      <div
        className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-10 group-hover:opacity-20 transition-opacity duration-500"
        style={{ background: color }}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 mb-2">{label}</p>
          <p className="text-3xl font-bold text-gray-900 tabular-nums">{displayed}</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300"
          style={{ background: color }}
        >
          {icon}
        </div>
      </div>
      {/* Bottom accent bar */}
      <motion.div
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, delay: delay + 0.3, ease: 'easeOut' }}
        className="absolute bottom-0 left-0 right-0 h-0.5 origin-left"
        style={{ background: color }}
      />
    </motion.div>
  );
}

// ── Class Filter Pill ──
function ClassPill({ kelas, active, onClick }: any) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
        active
          ? 'bg-slate-800 text-white border-slate-800 shadow-md'
          : 'bg-white text-gray-600 border-gray-200 hover:border-slate-400'
      }`}
    >
      {active && (
        <motion.div
          layoutId="pill-bg"
          className="absolute inset-0 rounded-lg bg-slate-800"
          style={{ zIndex: -1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}
      {kelas}
    </motion.button>
  );
}

// ── Status Badge ──
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { icon: React.ReactNode; label: string; cls: string }> = {
    HADIR:   { icon: <CheckCircle2 className="w-3 h-3" />, label: 'Hadir',   cls: COLORS.hadir.badge },
    IZIN:    { icon: <FileWarning className="w-3 h-3" />,  label: 'Izin',    cls: COLORS.izin.badge },
    SAKIT:   { icon: <HeartPulse className="w-3 h-3" />,  label: 'Sakit',   cls: COLORS.sakit.badge },
    INVALID: { icon: <XCircle className="w-3 h-3" />,     label: 'Invalid', cls: COLORS.invalid.badge },
    ALPA:    { icon: <AlertCircle className="w-3 h-3" />, label: 'Alpa',    cls: COLORS.alpa.badge },
  };
  const c = map[status] || map.ALPA;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${c.cls}`}>
      {c.icon} {c.label}
    </span>
  );
}

// ── Main Dashboard ──
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ totalToday: 0, hadirToday: 0, izinToday: 0, sakitToday: 0, invalidToday: 0, totalStudents: 0 });
  const [attendance, setAttendance] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [deleteAllDialog, setDeleteAllDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [absenceTrend, setAbsenceTrend] = useState<any[]>([]);
  const [attendanceRatio, setAttendanceRatio] = useState({ hadir: 0, izin: 0, sakit: 0, alpa: 0, invalid: 0 });
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');

  const fetchStats = async () => { const r = await fetch('/api/admin/stats'); if (r.ok) setStats(await r.json()); };
  const fetchAttendance = async () => {
    const r = await fetch(`/api/admin/attendance?page=${page}&limit=50`);
    if (r.ok) { const d = await r.json(); setAttendance(d.data); setTotalPages(d.meta.totalPages); }
    setIsLoading(false);
  };
  const fetchCharts = async () => {
    const [r1, r2] = await Promise.all([fetch('/api/admin/charts/absence-trend'), fetch('/api/admin/charts/attendance-ratio')]);
    if (r1.ok) setAbsenceTrend(await r1.json());
    if (r2.ok) setAttendanceRatio(await r2.json());
  };

  useEffect(() => {
    fetchStats(); fetchAttendance(); fetchCharts();
    const i = setInterval(() => { fetchStats(); fetchAttendance(); }, 10000);
    return () => clearInterval(i);
  }, [page]);

  // Deduplicate & build class list
  const deduplicated = useMemo(() => {
    const m = new Map();
    attendance.forEach((r: any) => { if (!m.has(r.nis)) m.set(r.nis, r); });
    return Array.from(m.values());
  }, [attendance]);

  const kelasList = useMemo(() => {
    const set = new Set(deduplicated.map((r: any) => r.student?.kelas || r.kelas).filter(Boolean));
    return ['Semua', ...Array.from(set).sort()];
  }, [deduplicated]);

  const filteredAttendance = useMemo(() => {
    if (selectedKelas === 'Semua') return deduplicated;
    return deduplicated.filter((r: any) => (r.student?.kelas || r.kelas) === selectedKelas);
  }, [deduplicated, selectedKelas]);

  const handleDelete = async () => {
    if (!deleteDialog.id) return; setIsDeleting(true);
    try { const r = await fetch(`/api/admin/attendance/${deleteDialog.id}`, { method: 'DELETE' }); if (r.ok) { fetchAttendance(); fetchStats(); } }
    finally { setIsDeleting(false); setDeleteDialog({ open: false, id: null }); }
  };
  const handleDeleteAll = async () => {
    setIsDeleting(true);
    try { const r = await fetch('/api/admin/attendance', { method: 'DELETE' }); if (r.ok) { setPage(1); fetchAttendance(); fetchStats(); fetchCharts(); } }
    finally { setIsDeleting(false); setDeleteAllDialog(false); }
  };
  const handleStatusChange = async (id: string, status: string) => {
    await fetch(`/api/admin/attendance/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    fetchAttendance(); fetchStats(); fetchCharts();
  };
  const handleExportCSV = async () => {
    const r = await fetch(`/api/admin/reports?month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`);
    if (!r.ok) return;
    const { data } = await r.json();
    if (!data.length) return;
    const headers = ['Tanggal', 'Waktu', 'NIS', 'Nama', 'Kelas', 'Status', 'Jarak'];
    const csv = [headers.join(','), ...data.map((r: any) => [r.tanggal, r.waktu, r.nis, r.nama, r.kelas, r.status, r.jarak].join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
    link.download = `Rekap_Presensi_${format(new Date(), 'yyyy-MM')}.csv`; link.click();
  };

  // Chart configs
  const barData = {
    labels: absenceTrend.map(d => d.kelas),
    datasets: [
      { label: 'Izin',  data: absenceTrend.map(d => d.izin),  backgroundColor: COLORS.izin.bg },
      { label: 'Sakit', data: absenceTrend.map(d => d.sakit), backgroundColor: COLORS.sakit.bg },
      { label: 'Alpa',  data: absenceTrend.map(d => d.alpa),  backgroundColor: COLORS.alpa.bg },
    ]
  };
  const barOpts: any = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, pointStyleWidth: 8, font: { family: 'inherit', size: 11 }, padding: 16 } },
      title: { display: true, text: `Ketidakhadiran per Kelas — ${format(new Date(), 'MMMM yyyy', { locale: id })}`, font: { family: 'inherit', size: 13, weight: '600' }, color: '#111827', padding: { bottom: 20 } },
      tooltip: { backgroundColor: '#1e293b', titleFont: { family: 'inherit' }, bodyFont: { family: 'inherit' }, padding: 10, cornerRadius: 8 }
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { family: 'inherit', size: 11 } } },
      y: { beginAtZero: true, grid: { color: '#f3f4f6' }, ticks: { font: { family: 'inherit', size: 11 }, stepSize: 1 } }
    }
  };

  const totalRatio = attendanceRatio.hadir + attendanceRatio.izin + attendanceRatio.sakit + attendanceRatio.alpa + attendanceRatio.invalid;
  const pieData = {
    labels: ['Hadir', 'Izin', 'Sakit', 'Alpa', 'Invalid'],
    datasets: [{
      data: [attendanceRatio.hadir, attendanceRatio.izin, attendanceRatio.sakit, attendanceRatio.alpa, attendanceRatio.invalid],
      backgroundColor: [COLORS.hadir.bg, COLORS.izin.bg, COLORS.sakit.bg, COLORS.alpa.bg, COLORS.invalid.bg],
      borderWidth: 3, borderColor: '#fff',
    }]
  };
  const pieOpts: any = {
    responsive: true, maintainAspectRatio: false, cutout: '62%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, pointStyleWidth: 8, font: { family: 'inherit', size: 11 }, padding: 14 } },
      title: { display: true, text: 'Rasio Kehadiran Bulan Ini', font: { family: 'inherit', size: 13, weight: '600' }, color: '#111827', padding: { bottom: 16 } },
      tooltip: { backgroundColor: '#1e293b', titleFont: { family: 'inherit' }, bodyFont: { family: 'inherit' }, padding: 10, cornerRadius: 8 }
    }
  };

  // Hitung ringkasan per kelas yang dipilih
  const kelasSummary = useMemo(() => {
    const data = filteredAttendance;
    return {
      hadir:   data.filter(r => r.status === 'HADIR').length,
      izin:    data.filter(r => r.status === 'IZIN').length,
      sakit:   data.filter(r => r.status === 'SAKIT').length,
      alpa:    data.filter(r => r.status === 'ALPA').length,
      invalid: data.filter(r => r.status === 'INVALID').length,
    };
  }, [filteredAttendance]);

  const statCards = [
    { label: 'Hadir', value: stats.hadirToday, color: COLORS.hadir.bg, icon: <CheckCircle2 className="w-5 h-5 text-white" /> },
    { label: 'Izin',  value: stats.izinToday,  color: COLORS.izin.bg,  icon: <FileWarning className="w-5 h-5 text-white" /> },
    { label: 'Sakit', value: stats.sakitToday, color: COLORS.sakit.bg, icon: <HeartPulse className="w-5 h-5 text-white" /> },
    { label: 'Invalid', value: stats.invalidToday, color: COLORS.invalid.bg, icon: <XCircle className="w-5 h-5 text-white" /> },
    { label: 'Total Siswa', value: stats.totalStudents, color: '#0f172a', icon: <Users className="w-5 h-5 text-white" /> },
  ];

  return (
    <>
      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => !isDeleting && setDeleteDialog({ open: false, id: null })} onConfirm={handleDelete} title="Hapus Data Presensi" description="Data ini akan dihapus permanen dan tidak bisa dikembalikan." confirmLabel="Ya, Hapus" isLoading={isDeleting} />
      <ConfirmDialog isOpen={deleteAllDialog} onClose={() => !isDeleting && setDeleteAllDialog(false)} onConfirm={handleDeleteAll} title="Hapus Semua Riwayat" description="Seluruh riwayat presensi akan dihapus permanen." confirmLabel="Hapus Semua" isLoading={isDeleting} />

      <div className="space-y-6">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                <School className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Dashboard Admin</h1>
            </div>
            <p className="text-gray-500 text-sm ml-10">
              {format(new Date(), "EEEE, d MMMM yyyy", { locale: id })} · Monitoring kehadiran real-time
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button variant="outline" onClick={handleExportCSV} className="gap-2 border-gray-200 text-sm h-9 rounded-xl font-medium">
                <Download className="w-4 h-4" /> Export CSV
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button onClick={() => setDeleteAllDialog(true)} className="gap-2 bg-red-600 hover:bg-red-700 text-white text-sm h-9 rounded-xl border-0 font-medium">
                <Trash2 className="w-4 h-4" /> Hapus Semua
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {statCards.map((s, i) => (
            <StatCard key={s.label} {...s} delay={i * 0.07} />
          ))}
        </div>

        {/* ── Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.35, ease: [0.23, 1, 0.32, 1] }}
            className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
          >
            <div className="h-[280px]">
              {absenceTrend.length > 0
                ? <Bar data={barData} options={barOpts} />
                : <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                    <TrendingUp className="w-10 h-10 opacity-30" />
                    <p className="text-sm">Belum ada data ketidakhadiran</p>
                  </div>
              }
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4, ease: [0.23, 1, 0.32, 1] }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
          >
            <div className="h-[280px]">
              {totalRatio > 0
                ? <Pie data={pieData} options={pieOpts} />
                : <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                    <Activity className="w-10 h-10 opacity-30" />
                    <p className="text-sm">Belum ada data</p>
                  </div>
              }
            </div>
          </motion.div>
        </div>

        {/* ── Attendance Table with Class Filter ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
        >
          {/* Table Header */}
          <div className="px-6 py-4 border-b border-gray-100">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Riwayat Presensi Hari Ini</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {selectedKelas === 'Semua' ? `${filteredAttendance.length} siswa tercatat` : `Kelas ${selectedKelas} · ${filteredAttendance.length} siswa`}
                </p>
              </div>

              {/* Class Filter */}
              {kelasList.length > 1 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  {kelasList.map(kelas => (
                    <ClassPill
                      key={kelas}
                      kelas={kelas}
                      active={selectedKelas === kelas}
                      onClick={() => setSelectedKelas(kelas)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Mini summary per kelas */}
            <AnimatePresence mode="wait">
              {selectedKelas !== 'Semua' && (
                <motion.div
                  key={selectedKelas}
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'Hadir', val: kelasSummary.hadir, color: COLORS.hadir },
                      { label: 'Izin', val: kelasSummary.izin, color: COLORS.izin },
                      { label: 'Sakit', val: kelasSummary.sakit, color: COLORS.sakit },
                      { label: 'Alpa', val: kelasSummary.alpa, color: COLORS.alpa },
                      { label: 'Invalid', val: kelasSummary.invalid, color: COLORS.invalid },
                    ].map(s => (
                      <span
                        key={s.label}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium"
                        style={{ background: s.color.light, color: s.color.text, border: `1px solid ${s.color.border}` }}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: s.color.bg }} />
                        {s.label}: {s.val}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow className="border-gray-100 hover:bg-transparent bg-gray-50/70">
                  <TableHead className="font-semibold text-gray-500 text-xs pl-6">Waktu</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs">Nama Siswa</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs">Kelas</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs">Jarak</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs">Status</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs">Ubah Status</TableHead>
                  <TableHead className="font-semibold text-gray-500 text-xs text-center pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i} className="border-gray-100">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j} className={j === 0 ? 'pl-6' : ''}>
                          <div className="h-4 bg-gray-100 rounded-md animate-pulse" style={{ width: `${60 + Math.random() * 40}%`, animationDelay: `${i * 0.1}s` }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filteredAttendance.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-16 text-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center gap-3 text-gray-400"
                      >
                        <Activity className="w-10 h-10 opacity-30" />
                        <p className="text-sm font-medium">Belum ada data presensi{selectedKelas !== 'Semua' ? ` kelas ${selectedKelas}` : ' hari ini'}</p>
                      </motion.div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <AnimatePresence>
                    {filteredAttendance.map((r, idx) => (
                      <motion.tr
                        key={r.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.2, delay: idx * 0.025 }}
                        className="border-gray-100 hover:bg-gray-50/80 transition-colors group"
                      >
                        <TableCell className="pl-6 font-mono text-xs tabular-nums text-gray-600">
                          {format(new Date(r.timestamp), 'HH:mm:ss')}
                        </TableCell>
                        <TableCell className="text-sm font-semibold text-gray-800">{r.student?.nama_siswa || r.nis}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
                            <GraduationCap className="w-3 h-3" />
                            {r.student?.kelas || r.kelas || '-'}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-gray-500 tabular-nums">
                          {r.distance != null ? (
                            <span className={`font-medium ${r.distance > 500 ? 'text-red-600' : 'text-gray-600'}`}>
                              {Math.round(r.distance)} m
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell><StatusBadge status={r.status} /></TableCell>
                        <TableCell>
                          <select
                            value={r.status}
                            onChange={e => handleStatusChange(r.id, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-slate-400 cursor-pointer hover:border-gray-400 transition-colors"
                          >
                            {['HADIR', 'IZIN', 'SAKIT', 'INVALID', 'ALPA'].map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </TableCell>
                        <TableCell className="text-center pr-6">
                          <motion.button
                            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                            onClick={() => setDeleteDialog({ open: true, id: r.id })}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </motion.button>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/50">
              <p className="text-xs text-gray-500">Halaman <span className="font-semibold text-gray-700">{page}</span> dari {totalPages}</p>
              <div className="flex gap-2">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="text-xs h-8 rounded-lg border-gray-200">
                    Sebelumnya
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="text-xs h-8 rounded-lg border-gray-200">
                    Berikutnya
                  </Button>
                </motion.div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
}