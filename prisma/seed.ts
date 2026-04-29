import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // ── Users ──
  const saHash = await bcrypt.hash('superadmin123', 10);
  const g1Hash = await bcrypt.hash('guru123', 10);
  const g2Hash = await bcrypt.hash('guru123', 10);

  const sa = await prisma.user.upsert({ where: { username: 'superadmin' }, update: {}, create: { username: 'superadmin', nama: 'Tata Usaha', password_hash: saHash, role: 'SUPER_ADMIN' } });
  const g1 = await prisma.user.upsert({ where: { username: 'guru1' }, update: {}, create: { username: 'guru1', nama: 'Budi Santoso', password_hash: g1Hash, role: 'GURU' } });
  const g2 = await prisma.user.upsert({ where: { username: 'guru2' }, update: {}, create: { username: 'guru2', nama: 'Sari Dewi', password_hash: g2Hash, role: 'GURU' } });

  console.log('Users seeded: superadmin, guru1, guru2');

  // ── Students ──
  const students = [
    { nis: '1001', nama_siswa: 'Ahmad Budi', kelas: 'X IPA 1' },
    { nis: '1002', nama_siswa: 'Siti Aminah', kelas: 'X IPA 1' },
    { nis: '1003', nama_siswa: 'Joko Susilo', kelas: 'X IPS 2' },
    { nis: '1004', nama_siswa: 'Rina Wati', kelas: 'XI IPA 3' },
    { nis: '1005', nama_siswa: 'Bagus Prakoso', kelas: 'XII IPS 1' },
    { nis: '1006', nama_siswa: 'Dewi Lestari', kelas: 'XII IPS 1' },
    { nis: '1007', nama_siswa: 'Bima Sakti', kelas: 'X IPA 2' },
    { nis: '1008', nama_siswa: 'Citra Kirana', kelas: 'XI IPS 1' },
  ];
  for (const s of students) await prisma.student.upsert({ where: { nis: s.nis }, update: {}, create: s });
  console.log(`Students seeded: ${students.length}`);

  // ── Teacher-Class assignments ──
  const assignments = [
    { user_id: g1.id, kelas: 'X IPA 1' },
    { user_id: g1.id, kelas: 'X IPA 2' },
    { user_id: g2.id, kelas: 'XI IPA 3' },
    { user_id: g2.id, kelas: 'XII IPS 1' },
  ];
  for (const a of assignments) {
    await prisma.teacherClass.upsert({
      where: { user_id_kelas: { user_id: a.user_id, kelas: a.kelas } },
      update: {}, create: a
    });
  }
  console.log('Teacher-class assignments seeded');

  // ── Holidays ──
  const holidays = [
    { date: new Date(2026, 7, 17), description: 'Hari Kemerdekaan RI' },
    { date: new Date(2026, 4, 1), description: 'Hari Buruh Internasional' },
    { date: new Date(2026, 5, 1), description: 'Hari Lahir Pancasila' },
  ];
  for (const h of holidays) {
    const d = new Date(h.date); d.setHours(0, 0, 0, 0);
    await prisma.holiday.upsert({ where: { date: d }, update: {}, create: { date: d, description: h.description } });
  }
  console.log('Holidays seeded');

  // ── Sample attendance for charts ──
  const today = new Date();
  const sampleAttendance = [
    { nis: '1001', kelas: 'X IPA 1', status: 'HADIR', latitude: -7.017, longitude: 110.397, distance: 10 },
    { nis: '1002', kelas: 'X IPA 1', status: 'IZIN', latitude: null, longitude: null, distance: null },
    { nis: '1003', kelas: 'X IPS 2', status: 'SAKIT', latitude: null, longitude: null, distance: null },
    { nis: '1005', kelas: 'XII IPS 1', status: 'HADIR', latitude: -7.017, longitude: 110.397, distance: 15 },
  ];
  for (const a of sampleAttendance) {
    await prisma.attendance.create({ data: { ...a, timestamp: today } });
  }
  console.log('Sample attendance seeded');

  console.log('\n--- Login Credentials ---');
  console.log('Super Admin: superadmin / superadmin123');
  console.log('Guru 1:      guru1 / guru123  (kelas: X IPA 1, X IPA 2)');
  console.log('Guru 2:      guru2 / guru123  (kelas: XI IPA 3, XII IPS 1)');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
