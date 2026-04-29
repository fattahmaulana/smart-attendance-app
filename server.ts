import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-for-dev';

// Haversine formula
function getDistanceFromLatLonInM(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SCHOOL_LAT = -6.9999;
const SCHOOL_LNG = 110.3853;
const MAX_DISTANCE_M = 50;

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// ─── Middleware ──────────────────────────────────────────
  const requireAuth = (req: any, res: any, next: any) => {
    const token = req.cookies.admin_token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try { req.user = jwt.verify(token, JWT_SECRET); next(); }
    catch { res.status(401).json({ error: 'Invalid token' }); }
  };

  const authorizeRole = (roles: string[]) => (req: any, res: any, next: any) => {
    if (!roles.includes(req.user?.role)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };

  // ─── Auth ───────────────────────────────────────────────
  app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, username: user.username, nama: user.nama, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
    res.cookie('admin_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' });
    res.json({ success: true, username: user.username, nama: user.nama, role: user.role });
  });

  app.post('/api/auth/logout', (_req, res) => { res.clearCookie('admin_token'); res.json({ success: true }); });
  app.get('/api/auth/me', requireAuth, (req: any, res) => { res.json({ user: req.user }); });

  // ─── Public Config (single source of truth for coordinates) ──
  app.get('/api/config', (_req, res) => {
    res.json({ schoolLat: SCHOOL_LAT, schoolLng: SCHOOL_LNG, maxDistance: MAX_DISTANCE_M });
  });

  // ─── Student Public ─────────────────────────────────────
  app.get('/api/students/:nis', async (req, res) => {
    const student = await prisma.student.findUnique({ where: { nis: req.params.nis } });
    if (!student) return res.status(404).json({ error: 'Not found' });
    res.json(student);
  });

  // ─── Scan & Validate Attendance ─────────────────────────
  app.post('/api/attendance/scan', async (req, res) => {
    const { nis, token, latitude, longitude } = req.body;
    if (!nis || !token || latitude === undefined || longitude === undefined)
      return res.status(400).json({ error: 'Missing required fields' });

    const student = await prisma.student.findUnique({ where: { nis } });
    if (!student) return res.status(404).json({ error: 'Siswa tidak ditemukan. Pastikan NIS benar.' });

    const session = await prisma.qrSession.findUnique({ where: { token } });
    if (!session) return res.status(400).json({ error: 'QR Code tidak valid atau sudah kedaluwarsa' });
    if (new Date() > session.expired_at) return res.status(400).json({ error: 'QR Code sudah kedaluwarsa' });

    // Validate class match if session is class-bound
    if (session.kelas && session.kelas !== student.kelas) {
      return res.status(400).json({ error: `QR Code ini untuk kelas ${session.kelas}, bukan kelas Anda (${student.kelas}).` });
    }

    const distance = getDistanceFromLatLonInM(latitude, longitude, SCHOOL_LAT, SCHOOL_LNG);
    const status = distance <= MAX_DISTANCE_M ? 'HADIR' : 'INVALID';

    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    const existing = await prisma.attendance.findFirst({ where: { nis, timestamp: { gte: startOfToday } } });

    if (existing) {
      if (existing.status === 'HADIR') return res.status(409).json({ error: 'Anda sudah melakukan presensi hari ini', distance, student });
      const updated = await prisma.attendance.update({
        where: { id: existing.id },
        data: { latitude, longitude, distance, status, kelas: student.kelas, timestamp: new Date() },
        include: { student: true }
      });
      if (status === 'INVALID') return res.status(400).json({ error: `Lokasi di luar jangkauan (${Math.round(distance)}m). Maksimal ${MAX_DISTANCE_M}m.`, distance, student, updated: true });
      return res.json({ success: true, message: 'Presensi berhasil diperbarui', distance, student, updated: true });
    }

    await prisma.attendance.create({ data: { nis, latitude, longitude, distance, status, kelas: student.kelas }, include: { student: true } });
    if (status === 'INVALID') return res.status(400).json({ error: `Lokasi di luar jangkauan (${Math.round(distance)}m). Maksimal ${MAX_DISTANCE_M}m.`, distance, student });
    res.json({ success: true, message: 'Presensi berhasil dicatat', distance, student });
  });

  // ═══════════════════════════════════════════════════════
  // SUPER ADMIN ROUTES
  // ═══════════════════════════════════════════════════════

  // ─── Stats ──────────────────────────────────────────────
  app.get('/api/admin/stats', requireAuth, async (_req, res) => {
    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    const allToday = await prisma.attendance.findMany({ where: { timestamp: { gte: startOfToday } }, orderBy: { timestamp: 'desc' } });
    const unique = new Map<string, any>(); allToday.forEach(r => { if (!unique.has(r.nis)) unique.set(r.nis, r); });
    const records = Array.from(unique.values());
    const totalStudents = await prisma.student.count();
    res.json({
      totalToday: records.filter(r => r.status === 'HADIR').length,
      hadirToday: records.filter(r => r.status === 'HADIR').length,
      izinToday: records.filter(r => r.status === 'IZIN').length,
      sakitToday: records.filter(r => r.status === 'SAKIT').length,
      invalidToday: records.filter(r => r.status === 'INVALID').length,
      totalStudents
    });
  });

  // ─── Attendance CRUD ────────────────────────────────────
  app.get('/api/admin/attendance', requireAuth, async (req, res) => {
    const { page = '1', limit = '10', status, date } = req.query;
    const pageNum = parseInt(page as string); const limitNum = parseInt(limit as string);
    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (date) {
      const s = new Date(date as string); s.setHours(0, 0, 0, 0);
      const e = new Date(date as string); e.setHours(23, 59, 59, 999);
      where.timestamp = { gte: s, lte: e };
    }
    const [total, records] = await Promise.all([
      prisma.attendance.count({ where }),
      prisma.attendance.findMany({ where, include: { student: true }, orderBy: { timestamp: 'desc' }, skip: (pageNum - 1) * limitNum, take: limitNum })
    ]);
    res.json({ data: records, meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } });
  });

  app.delete('/api/admin/attendance', requireAuth, authorizeRole(['SUPER_ADMIN']), async (_req, res) => {
    try { await prisma.attendance.deleteMany({}); res.json({ success: true, message: 'Semua data presensi berhasil dihapus' }); }
    catch { res.status(500).json({ error: 'Gagal menghapus semua data presensi' }); }
  });

  app.delete('/api/admin/attendance/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    try { await prisma.attendance.delete({ where: { id: req.params.id } }); res.json({ success: true }); }
    catch { res.status(500).json({ error: 'Gagal menghapus data presensi' }); }
  });

  // Manual status update (IZIN / SAKIT)
  app.put('/api/admin/attendance/:id/status', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { status } = req.body;
    if (!['HADIR', 'IZIN', 'SAKIT', 'INVALID', 'ALPA'].includes(status)) return res.status(400).json({ error: 'Status tidak valid' });
    try {
      const record = await prisma.attendance.update({ where: { id: req.params.id }, data: { status }, include: { student: true } });
      res.json(record);
    } catch { res.status(500).json({ error: 'Gagal mengubah status' }); }
  });

  // ─── Students CRUD ──────────────────────────────────────
  app.get('/api/admin/students', requireAuth, async (_req, res) => {
    res.json(await prisma.student.findMany({ orderBy: { nama_siswa: 'asc' } }));
  });

  app.post('/api/admin/students', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { nis, nama_siswa, kelas, keterangan, status } = req.body;
    try { res.json(await prisma.student.create({ data: { nis, nama_siswa, kelas, keterangan, status } })); }
    catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'NIS sudah terdaftar' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.put('/api/admin/students/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { nis, nama_siswa, kelas, keterangan, status } = req.body;
    try { res.json(await prisma.student.update({ where: { id: req.params.id }, data: { nis, nama_siswa, kelas, keterangan, status } })); }
    catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'NIS sudah terdaftar' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.delete('/api/admin/students/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    try { await prisma.student.delete({ where: { id: req.params.id } }); res.json({ success: true }); }
    catch { res.status(500).json({ error: 'Server error' }); }
  });

  app.post('/api/admin/students/import', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { students } = req.body;
    if (!Array.isArray(students)) return res.status(400).json({ error: 'Invalid data format' });
    try {
      let imported = 0;
      for (const s of students) {
        if (s.nis && s.nama_siswa && s.kelas) {
          await prisma.student.upsert({
            where: { nis: String(s.nis) },
            update: { nama_siswa: s.nama_siswa, kelas: s.kelas, keterangan: s.keterangan ? String(s.keterangan) : null, status: s.status ? String(s.status) : null },
            create: { nis: String(s.nis), nama_siswa: s.nama_siswa, kelas: s.kelas, keterangan: s.keterangan ? String(s.keterangan) : null, status: s.status ? String(s.status) : null }
          });
          imported++;
        }
      }
      res.json({ success: true, imported });
    } catch { res.status(500).json({ error: 'Import failed' }); }
  });

  // ─── Teachers CRUD ──────────────────────────────────────
  app.get('/api/admin/teachers', requireAuth, authorizeRole(['SUPER_ADMIN']), async (_req, res) => {
    const teachers = await prisma.user.findMany({
      where: { role: 'GURU' },
      include: { teacher_classes: true },
      orderBy: { nama: 'asc' }
    });
    res.json(teachers.map(t => ({ id: t.id, username: t.username, nama: t.nama, role: t.role, created_at: t.created_at, classes: t.teacher_classes.map(tc => ({ id: tc.id, kelas: tc.kelas })) })));
  });

  app.post('/api/admin/teachers', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { username, nama, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username dan password wajib diisi' });
    try {
      const hash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({ data: { username, nama: nama || '', password_hash: hash, role: 'GURU' } });
      res.json({ id: user.id, username: user.username, nama: user.nama, role: user.role });
    } catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'Username sudah terdaftar' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.put('/api/admin/teachers/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { username, nama, password } = req.body;
    const data: any = {};
    if (username) data.username = username;
    if (nama !== undefined) data.nama = nama;
    if (password) data.password_hash = await bcrypt.hash(password, 10);
    try { const user = await prisma.user.update({ where: { id: req.params.id }, data }); res.json({ id: user.id, username: user.username, nama: user.nama }); }
    catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'Username sudah terdaftar' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.delete('/api/admin/teachers/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    try { await prisma.user.delete({ where: { id: req.params.id } }); res.json({ success: true }); }
    catch { res.status(500).json({ error: 'Server error' }); }
  });

  // ─── Teacher-Class Assignment ───────────────────────────
  app.post('/api/admin/teacher-classes', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { user_id, kelas } = req.body;
    try { res.json(await prisma.teacherClass.create({ data: { user_id, kelas } })); }
    catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'Guru sudah ditugaskan ke kelas ini' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.delete('/api/admin/teacher-classes/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    try { await prisma.teacherClass.delete({ where: { id: req.params.id } }); res.json({ success: true }); }
    catch { res.status(500).json({ error: 'Server error' }); }
  });

  // ─── Holidays CRUD ──────────────────────────────────────
  app.get('/api/admin/holidays', requireAuth, async (_req, res) => {
    res.json(await prisma.holiday.findMany({ orderBy: { date: 'asc' } }));
  });

  app.post('/api/admin/holidays', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { date, description } = req.body;
    if (!date || !description) return res.status(400).json({ error: 'Tanggal dan deskripsi wajib diisi' });
    try {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      res.json(await prisma.holiday.create({ data: { date: d, description } }));
    } catch (e: any) { if (e.code === 'P2002') return res.status(400).json({ error: 'Tanggal libur sudah ada' }); res.status(500).json({ error: 'Server error' }); }
  });

  app.delete('/api/admin/holidays/:id', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    try { await prisma.holiday.delete({ where: { id: req.params.id } }); res.json({ success: true }); }
    catch { res.status(500).json({ error: 'Server error' }); }
  });

  // ─── Charts Data ────────────────────────────────────────
  app.get('/api/admin/charts/absence-trend', requireAuth, async (req, res) => {
    const { month, year } = req.query;
    const y = parseInt(year as string) || new Date().getFullYear();
    const m = parseInt(month as string) || new Date().getMonth() + 1;
    const start = new Date(y, m - 1, 1); const end = new Date(y, m, 0, 23, 59, 59, 999);

    const allAttendance = await prisma.attendance.findMany({
      where: { timestamp: { gte: start, lte: end }, status: { not: 'HADIR' } },
      select: { kelas: true, status: true }
    });
    const allStudents = await prisma.student.findMany({ select: { kelas: true } });
    const classes = [...new Set(allStudents.map(s => s.kelas))].sort();
    const result = classes.map(k => ({
      kelas: k,
      izin: allAttendance.filter(a => a.kelas === k && a.status === 'IZIN').length,
      sakit: allAttendance.filter(a => a.kelas === k && a.status === 'SAKIT').length,
      alpa: allAttendance.filter(a => a.kelas === k && a.status === 'ALPA').length,
      invalid: allAttendance.filter(a => a.kelas === k && a.status === 'INVALID').length,
    }));
    res.json(result);
  });

  app.get('/api/admin/charts/attendance-ratio', requireAuth, async (req, res) => {
    const { month, year } = req.query;
    const y = parseInt(year as string) || new Date().getFullYear();
    const m = parseInt(month as string) || new Date().getMonth() + 1;
    const start = new Date(y, m - 1, 1); const end = new Date(y, m, 0, 23, 59, 59, 999);

    const all = await prisma.attendance.findMany({ where: { timestamp: { gte: start, lte: end } }, select: { status: true } });
    res.json({
      hadir: all.filter(a => a.status === 'HADIR').length,
      izin: all.filter(a => a.status === 'IZIN').length,
      sakit: all.filter(a => a.status === 'SAKIT').length,
      alpa: all.filter(a => a.status === 'ALPA').length,
      invalid: all.filter(a => a.status === 'INVALID').length,
    });
  });

  // ─── Reports (Monthly Recap) ────────────────────────────
  app.get('/api/admin/reports', requireAuth, authorizeRole(['SUPER_ADMIN']), async (req, res) => {
    const { month, year } = req.query;
    const y = parseInt(year as string) || new Date().getFullYear();
    const m = parseInt(month as string) || new Date().getMonth() + 1;
    const start = new Date(y, m - 1, 1); const end = new Date(y, m, 0, 23, 59, 59, 999);

    const records = await prisma.attendance.findMany({
      where: { timestamp: { gte: start, lte: end } },
      include: { student: true },
      orderBy: { timestamp: 'asc' }
    });

    const csvData = records.map(r => ({
      tanggal: r.timestamp.toISOString().split('T')[0],
      waktu: r.timestamp.toISOString().split('T')[1]?.substring(0, 8),
      nis: r.nis, nama: r.student.nama_siswa, kelas: r.student.kelas,
      status: r.status, jarak: r.distance ? Math.round(r.distance) : '-'
    }));
    res.json({ month: m, year: y, total: csvData.length, data: csvData });
  });

  // ─── Available Classes ──────────────────────────────────
  app.get('/api/admin/classes', requireAuth, async (_req, res) => {
    const students = await prisma.student.findMany({ select: { kelas: true }, distinct: ['kelas'] });
    res.json(students.map(s => s.kelas).sort());
  });

  // ═══════════════════════════════════════════════════════
  // GURU ROUTES
  // ═══════════════════════════════════════════════════════

  app.get('/api/guru/classes', requireAuth, authorizeRole(['GURU']), async (req: any, res) => {
    const classes = await prisma.teacherClass.findMany({ where: { user_id: req.user.id } });
    res.json(classes.map(c => ({ id: c.id, kelas: c.kelas })));
  });

  app.get('/api/guru/qr/:kelas', requireAuth, authorizeRole(['GURU']), async (req: any, res) => {
    const { kelas } = req.params;
    // Verify guru is assigned to this class
    const assignment = await prisma.teacherClass.findFirst({ where: { user_id: req.user.id, kelas } });
    if (!assignment) return res.status(403).json({ error: 'Anda tidak ditugaskan untuk kelas ini' });

    await prisma.qrSession.deleteMany({ where: { expired_at: { lt: new Date() } } });
    const token = crypto.randomBytes(32).toString('hex');
    const expired_at = new Date(Date.now() + 60 * 1000);
    const session = await prisma.qrSession.create({ data: { token, expired_at, kelas, created_by_id: req.user.id } });
    res.json({ token: session.token, expired_at: session.expired_at, kelas });
  });

  app.get('/api/guru/attendance/:kelas', requireAuth, authorizeRole(['GURU']), async (req: any, res) => {
    const { kelas } = req.params;
    const assignment = await prisma.teacherClass.findFirst({ where: { user_id: req.user.id, kelas } });
    if (!assignment) return res.status(403).json({ error: 'Anda tidak ditugaskan untuk kelas ini' });

    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    const records = await prisma.attendance.findMany({
      where: { kelas, timestamp: { gte: startOfToday } },
      include: { student: true },
      orderBy: { timestamp: 'desc' }
    });
    const totalStudents = await prisma.student.count({ where: { kelas } });
    res.json({ records, totalStudents });
  });

  // Legacy QR route (keep for compatibility, Super Admin can also generate)
  app.get('/api/admin/qr', requireAuth, async (req: any, res) => {
    await prisma.qrSession.deleteMany({ where: { expired_at: { lt: new Date() } } });
    const token = crypto.randomBytes(32).toString('hex');
    const expired_at = new Date(Date.now() + 60 * 1000);
    const session = await prisma.qrSession.create({ data: { token, expired_at, created_by_id: req.user.id } });
    res.json({ token: session.token, expired_at: session.expired_at });
  });

  // ─── Export for Vercel ────────────────────────────────
  
export default app;

if (!process.env.VERCEL) {
  const PORT = parseInt(process.env.PORT || '3000', 10);
  async function startServer() {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
      app.use(vite.middlewares);
    } else {
      const publicPath = path.join(process.cwd(), 'dist', 'public');
      app.use(express.static(publicPath, { maxAge: '1d', index: false }));
      app.get('*', (req, res) => {
        res.sendFile(path.join(publicPath, 'index.html'), (err) => { if (err) res.status(404).json({ error: 'Not found' }); });
      });
    }

    app.listen(PORT, '0.0.0.0', () => { console.log(`Server running on http://localhost:${PORT}`); });
  }
  startServer();
}
