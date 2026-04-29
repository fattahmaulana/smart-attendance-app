import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { RefreshCw, CheckCircle2, XCircle, Users, Activity, Maximize2, X, AlertCircle, FileWarning, HeartPulse } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function GuruDashboard() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<{ id: string; kelas: string }[]>([]);
  const [selectedKelas, setSelectedKelas] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [qrExpiresAt, setQrExpiresAt] = useState<Date | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isQrFullscreen, setIsQrFullscreen] = useState(false);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/guru/classes').then(r => { if (!r.ok) return; return r.json(); })
      .then(data => { if (data?.length > 0) { setClasses(data); setSelectedKelas(data[0].kelas); } setIsLoading(false); });
  }, []);

  const generateQR = async () => {
    if (!selectedKelas) return;
    const r = await fetch(`/api/guru/qr/${encodeURIComponent(selectedKelas)}`);
    if (r.ok) { const d = await r.json(); setQrToken(d.token); setQrExpiresAt(new Date(d.expired_at)); }
    else if (r.status === 401) navigate('/login');
  };

  const fetchAttendance = async () => {
    if (!selectedKelas) return;
    const r = await fetch(`/api/guru/attendance/${encodeURIComponent(selectedKelas)}`);
    if (r.ok) { const d = await r.json(); setAttendance(d.records); setTotalStudents(d.totalStudents); }
  };

  useEffect(() => { if (selectedKelas) { generateQR(); fetchAttendance(); } }, [selectedKelas]);
  useEffect(() => { if (!selectedKelas) return; const i = setInterval(fetchAttendance, 5000); return () => clearInterval(i); }, [selectedKelas]);

  useEffect(() => {
    if (!qrExpiresAt) return;
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((qrExpiresAt.getTime() - Date.now()) / 1000));
      setTimeLeft(diff);
      if (diff === 0) generateQR();
    }, 1000);
    return () => clearInterval(timer);
  }, [qrExpiresAt]);

  const hadirCount = attendance.filter(r => r.status === 'HADIR').length;
  const belumScan = totalStudents - new Set(attendance.map(r => r.nis)).size;

  const statusBadge = (s: string) => {
    const map: any = {
      HADIR: { cls: 'bg-blue-50 text-blue-700 border-blue-100', icon: <CheckCircle2 className="w-3 h-3" /> },
      IZIN: { cls: 'bg-amber-50 text-amber-700 border-amber-100', icon: <FileWarning className="w-3 h-3" /> },
      SAKIT: { cls: 'bg-purple-50 text-purple-700 border-purple-100', icon: <HeartPulse className="w-3 h-3" /> },
      INVALID: { cls: 'bg-red-50 text-red-700 border-red-100', icon: <XCircle className="w-3 h-3" /> },
      ALPA: { cls: 'bg-gray-100 text-gray-700 border-gray-200', icon: <AlertCircle className="w-3 h-3" /> },
    };
    const c = map[s] || map.ALPA;
    return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${c.cls}`}>{c.icon} {s}</span>;
  };

  if (isLoading) return <div className="flex items-center justify-center h-64 text-[#71717A]">Memuat...</div>;
  if (classes.length === 0) return (
    <div className="flex flex-col items-center justify-center h-64 text-[#71717A]">
      <Activity className="w-12 h-12 mb-3 opacity-20" />
      <p className="text-lg font-medium text-[#09090B]">Belum ada kelas ditugaskan</p>
      <p className="text-sm mt-1">Hubungi Super Admin untuk ditugaskan ke kelas.</p>
    </div>
  );

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#09090B]">Dashboard Presensi</h1>
            <p className="text-[#71717A] mt-1 text-sm">Generate QR Code dan pantau kehadiran kelas Anda.</p>
          </div>
          <select value={selectedKelas} onChange={e => setSelectedKelas(e.target.value)}
            className="border border-[#E4E4E7] rounded-lg px-4 py-2 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb] min-w-[160px]">
            {classes.map(c => <option key={c.id} value={c.kelas}>{c.kelas}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
          {/* QR Card */}
          <Card className="md:col-span-1 lg:row-span-2 border-[#E4E4E7] shadow-none rounded-xl flex flex-col bg-white">
            <CardHeader className="text-center pb-3 border-b border-[#E4E4E7]">
              <CardTitle className="text-base font-semibold">QR Presensi — {selectedKelas}</CardTitle>
              <CardDescription className="text-xs text-[#71717A]">Otomatis refresh setiap menit</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center space-y-5 pt-5">
              <div className="bg-white p-3 rounded-lg border border-[#E4E4E7] cursor-pointer hover:border-[#09090B] transition-colors relative group" onClick={() => setIsQrFullscreen(true)}>
                {qrToken ? (
                  <><QRCodeSVG value={qrToken} size={180} level="H" /><div className="absolute inset-0 bg-white/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg"><Maximize2 className="w-7 h-7 text-[#09090B]" /></div></>
                ) : <div className="w-[180px] h-[180px] bg-[#F9FAFB] animate-pulse rounded-md" />}
              </div>
              <div className="w-full max-w-[196px] space-y-2">
                <div className="flex justify-between text-xs font-medium text-[#71717A]"><span>Refresh dalam</span><span className={timeLeft <= 10 ? 'text-red-600 font-semibold' : 'text-[#09090B]'}>{timeLeft}s</span></div>
                <div className="h-1.5 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-1000 ${timeLeft <= 10 ? 'bg-red-500' : 'bg-[#09090B]'}`} style={{ width: `${(timeLeft / 60) * 100}%` }} />
                </div>
              </div>
              <Button variant="outline" onClick={generateQR} className="w-full max-w-[196px] gap-2 rounded-lg border-[#E4E4E7] text-sm h-9"><RefreshCw className="w-3.5 h-3.5" /> Refresh Manual</Button>
            </CardContent>
          </Card>

          {/* Stat Cards */}
          {[
            { icon: <CheckCircle2 className="w-5 h-5" />, label: 'Hadir', value: hadirCount, sub: `/ ${totalStudents}` },
            { icon: <Users className="w-5 h-5" />, label: 'Belum Scan', value: belumScan, sub: null },
            { icon: <Users className="w-5 h-5" />, label: 'Total Siswa', value: totalStudents, sub: null },
          ].map((s, i) => (
            <Card key={i} className="border-[#E4E4E7] shadow-none rounded-xl bg-white">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-2.5 bg-[#F4F4F5] text-[#09090B] rounded-lg border border-[#E4E4E7]">{s.icon}</div>
                <div><p className="text-xs font-medium text-[#71717A]">{s.label}</p>
                  <div className="flex items-baseline gap-1.5 mt-0.5"><p className="text-2xl font-semibold text-[#09090B]">{s.value}</p>{s.sub && <p className="text-xs text-[#A1A1AA]">{s.sub}</p>}</div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Live Activity Table */}
          <Card className="md:col-span-2 lg:col-span-3 border-[#E4E4E7] shadow-none rounded-xl bg-white">
            <CardHeader className="pb-4 border-b border-[#E4E4E7]">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Activity className="w-4 h-4" /> Live Scan — {selectedKelas}
                <span className="ml-auto text-xs font-normal text-[#71717A]">Auto-refresh 5 detik</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-[#F9FAFB]">
                  <TableRow className="border-[#E4E4E7]">
                    <TableHead className="text-xs font-medium text-[#71717A]">Waktu</TableHead>
                    <TableHead className="text-xs font-medium text-[#71717A]">NIS</TableHead>
                    <TableHead className="text-xs font-medium text-[#71717A]">Nama Siswa</TableHead>
                    <TableHead className="text-xs font-medium text-[#71717A]">Jarak</TableHead>
                    <TableHead className="text-xs font-medium text-[#71717A]">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendance.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-14 text-[#71717A]">
                      <Activity className="w-8 h-8 mx-auto mb-2 opacity-20" /><p className="text-sm">Belum ada scan hari ini untuk kelas ini.</p>
                    </TableCell></TableRow>
                  ) : attendance.map(r => (
                    <TableRow key={r.id} className="border-[#E4E4E7] hover:bg-[#FAFAFA]">
                      <TableCell className="font-mono text-xs tabular-nums">{format(new Date(r.timestamp), 'HH:mm:ss')}</TableCell>
                      <TableCell className="text-xs text-[#71717A] font-mono">{r.nis}</TableCell>
                      <TableCell className="text-sm font-medium">{r.student?.nama_siswa || r.nis}</TableCell>
                      <TableCell className="text-xs text-[#71717A] tabular-nums">{r.distance != null ? `${Math.round(r.distance)} m` : '-'}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Fullscreen QR */}
      <AnimatePresence>
        {isQrFullscreen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-white/95 backdrop-blur-sm"
            onClick={() => setIsQrFullscreen(false)}>
            <button className="absolute top-6 right-6 p-2 rounded-full text-[#71717A] hover:text-[#09090B] hover:bg-[#F4F4F5]" onClick={() => setIsQrFullscreen(false)}><X className="w-6 h-6" /></button>
            <motion.div initial={{ scale: 0.92 }} animate={{ scale: 1 }} exit={{ scale: 0.92 }}
              className="bg-white p-10 rounded-2xl shadow-2xl border border-[#E4E4E7] flex flex-col items-center space-y-7 max-w-md w-full"
              onClick={e => e.stopPropagation()}>
              <div className="text-center"><h2 className="text-2xl font-bold">Kelas {selectedKelas}</h2><p className="text-sm text-[#71717A]">Arahkan kamera ke QR Code</p></div>
              <div className="p-4 bg-white border-2 border-[#E4E4E7] rounded-xl">
                {qrToken ? <QRCodeSVG value={qrToken} size={320} level="H" /> : <div className="w-[320px] h-[320px] bg-[#F4F4F5] animate-pulse rounded-xl" />}
              </div>
              <div className="w-full space-y-2">
                <div className="flex justify-between text-sm font-medium text-[#71717A]"><span>Refresh dalam</span><span className={timeLeft <= 10 ? 'text-red-600 font-semibold' : ''}>{timeLeft}s</span></div>
                <div className="h-2 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-1000 ${timeLeft <= 10 ? 'bg-red-500' : 'bg-[#09090B]'}`} style={{ width: `${(timeLeft / 60) * 100}%` }} />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
