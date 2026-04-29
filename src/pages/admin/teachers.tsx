import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Label } from '@/src/components/ui/label';
import { Input } from '@/src/components/ui/input';
import { Plus, Trash2, Edit, GraduationCap, BookOpen, X, AlertCircle, UserCog, School, KeyRound, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Teacher = { id: string; username: string; nama: string; classes: { id: string; kelas: string }[] };

// ── Reusable Drawer ──
function Drawer({ isOpen, onClose, children }: any) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[420px] bg-white shadow-2xl flex flex-col"
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Delete Confirm Dialog ──
function DeleteDialog({ isOpen, onClose, onConfirm, isLoading }: any) {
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
          style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-sm p-6 relative"
            onClick={e => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.08 }}
              className="mx-auto w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-4"
            >
              <AlertCircle className="w-7 h-7 text-red-500" />
            </motion.div>
            <div className="text-center space-y-1.5 mb-6">
              <h2 className="text-base font-semibold text-gray-900">Hapus Data Guru?</h2>
              <p className="text-sm text-gray-500">Semua penugasan kelas guru ini juga akan ikut dihapus secara permanen.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} disabled={isLoading} className="flex-1 h-10 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">Batal</button>
              <button onClick={onConfirm} disabled={isLoading} className="flex-1 h-10 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors">
                {isLoading ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Assign Class Dialog ──
function AssignDialog({ isOpen, onClose, teacher, availableClasses, onAssign }: any) {
  const [assignKelas, setAssignKelas] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (isOpen) setAssignKelas(''); }, [isOpen]);

  const filtered = availableClasses
    .filter((k: string) => !teacher?.classes.some((c: any) => c.kelas === k))
    .sort((a: string, b: string) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));

  const handleAssign = async () => {
    if (!assignKelas) return;
    setLoading(true);
    await onAssign(assignKelas);
    setLoading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-sm p-6 relative"
            onClick={e => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Tugaskan Kelas</h3>
                <p className="text-xs text-gray-500">untuk <span className="font-medium text-gray-700">{teacher?.nama}</span></p>
              </div>
            </div>
            <div className="space-y-1.5 mb-5">
              <Label className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Pilih Kelas</Label>
              <select
                value={assignKelas}
                onChange={e => setAssignKelas(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-300 transition-colors text-gray-700"
              >
                <option value="">Pilih kelas...</option>
                {filtered.map((k: string) => <option key={k} value={k}>{k}</option>)}
              </select>
              {filtered.length === 0 && (
                <p className="text-xs text-gray-400 mt-1">Semua kelas sudah ditugaskan ke guru ini.</p>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 h-10 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors">Batal</button>
              <button
                onClick={handleAssign} disabled={!assignKelas || loading}
                className="flex-1 h-10 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                {loading ? 'Menugaskan...' : 'Tugaskan'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Main Page ──
export default function AdminTeachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState({ username: '', nama: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTeacher, setAssignTeacher] = useState<Teacher | null>(null);

  const fetchTeachers = async () => {
    setIsLoading(true);
    try { const r = await fetch('/api/admin/teachers'); if (r.ok) setTeachers(await r.json()); }
    finally { setIsLoading(false); }
  };
  const fetchClasses = async () => {
    const r = await fetch('/api/admin/classes');
    if (r.ok) setAvailableClasses(await r.json());
  };

  useEffect(() => { fetchTeachers(); fetchClasses(); }, []);

  const openAdd = () => { setEditing(null); setForm({ username: '', nama: '', password: '' }); setDrawerOpen(true); };
  const openEdit = (t: Teacher) => { setEditing(t); setForm({ username: t.username, nama: t.nama, password: '' }); setDrawerOpen(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true);
    const url = editing ? `/api/admin/teachers/${editing.id}` : '/api/admin/teachers';
    const method = editing ? 'PUT' : 'POST';
    try {
      const body: any = { username: form.username, nama: form.nama };
      if (form.password) body.password = form.password;
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) { toast.success(editing ? 'Data guru diperbarui' : 'Guru berhasil ditambahkan'); setDrawerOpen(false); fetchTeachers(); }
      else { const err = await r.json(); toast.error(err.error || 'Gagal menyimpan'); }
    } finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    setIsDeleting(true);
    try {
      const r = await fetch(`/api/admin/teachers/${deleteDialog.id}`, { method: 'DELETE' });
      if (r.ok) { toast.success('Guru berhasil dihapus'); fetchTeachers(); }
      else toast.error('Gagal menghapus guru');
    } finally { setIsDeleting(false); setDeleteDialog({ open: false, id: null }); }
  };

  const handleAssign = async (kelas: string) => {
    if (!assignTeacher) return;
    const r = await fetch('/api/admin/teacher-classes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: assignTeacher.id, kelas })
    });
    if (r.ok) { toast.success(`Kelas ${kelas} ditugaskan ke ${assignTeacher.nama}`); setAssignOpen(false); fetchTeachers(); }
    else { const err = await r.json(); toast.error(err.error || 'Gagal menugaskan'); }
  };

  const handleRemoveClass = async (tcId: string) => {
    const r = await fetch(`/api/admin/teacher-classes/${tcId}`, { method: 'DELETE' });
    if (r.ok) { toast.success('Penugasan kelas dihapus'); fetchTeachers(); }
  };

  const formFields = [
    { id: 'nama', label: 'Nama Lengkap', placeholder: 'Nama lengkap guru', type: 'text', required: true, icon: <User className="w-4 h-4" /> },
    { id: 'username', label: 'Username', placeholder: 'Username login', type: 'text', required: true, icon: <UserCog className="w-4 h-4" /> },
    {
      id: 'password',
      label: editing ? 'Password (kosongkan jika tidak diubah)' : 'Password',
      placeholder: editing ? '••••••••' : 'Buat password',
      type: 'password', required: !editing,
      icon: <KeyRound className="w-4 h-4" />
    },
  ];

  return (
    <>
      <DeleteDialog
        isOpen={deleteDialog.open}
        onClose={() => !isDeleting && setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
      <AssignDialog
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        teacher={assignTeacher}
        availableClasses={availableClasses}
        onAssign={handleAssign}
      />
      <Drawer isOpen={drawerOpen} onClose={() => !submitting && setDrawerOpen(false)}>
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center">
              {editing ? <Edit className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">{editing ? 'Edit Data Guru' : 'Tambah Guru Baru'}</h2>
              <p className="text-xs text-gray-500">{editing ? `Mengubah data: ${editing.nama}` : 'Isi formulir di bawah ini'}</p>
            </div>
          </div>
          <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-4 flex-1">
            {formFields.map((field, idx) => (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.3 }}
                className="space-y-1.5"
              >
                <Label htmlFor={field.id} className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                  <span className="text-gray-400">{field.icon}</span>
                  {field.label}
                  {field.required && <span className="text-red-500">*</span>}
                </Label>
                <Input
                  id={field.id}
                  type={field.type}
                  value={(form as any)[field.id]}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [field.id]: e.target.value })}
                  placeholder={field.placeholder}
                  required={field.required}
                  className="h-10 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus-visible:ring-slate-400 text-sm transition-colors placeholder:text-gray-400"
                />
              </motion.div>
            ))}
          </div>

          {/* Drawer Footer */}
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 space-y-2 shrink-0">
            <button
              type="submit" disabled={submitting}
              className="w-full h-10 bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              {submitting ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Guru'}
            </button>
            <button
              type="button" onClick={() => setDrawerOpen(false)}
              className="w-full h-10 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors"
            >
              Batal
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Page ── */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }} className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                <School className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Manajemen Guru</h1>
            </div>
            <p className="text-gray-500 text-sm ml-10">{teachers.length} guru terdaftar · Kelola akun dan penugasan kelas</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 h-9 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" /> Tambah Guru
          </motion.button>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow className="border-gray-100 hover:bg-transparent bg-gray-50/70">
                  <TableHead className="py-3 pl-6 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nama Guru</TableHead>
                  <TableHead className="py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Username</TableHead>
                  <TableHead className="py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Kelas yang Diampu</TableHead>
                  <TableHead className="py-3 pr-6 text-xs font-semibold text-gray-500 uppercase tracking-wide text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i} className="border-gray-100">
                      {[1,2,3,4].map(j => (
                        <TableCell key={j} className="py-4 first:pl-6 last:pr-6">
                          <div className="h-4 bg-gray-100 rounded-md animate-pulse" style={{ width: `${50 + Math.random()*40}%`, animationDelay: `${i*80}ms` }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : teachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-gray-400">
                        <GraduationCap className="w-10 h-10 opacity-30" />
                        <div>
                          <p className="text-sm font-semibold text-gray-600">Belum ada data guru</p>
                          <p className="text-xs text-gray-400 mt-0.5">Tambah guru baru dengan tombol di atas</p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <AnimatePresence>
                    {teachers.map((t, idx) => (
                      <motion.tr
                        key={t.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.04 }}
                        className="border-gray-100 hover:bg-gray-50/80 transition-colors group"
                      >
                        <TableCell className="py-3.5 pl-6">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                              <span className="text-xs font-bold text-slate-600">
                                {(t.nama || t.username).charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <span className="text-sm font-semibold text-gray-900">{t.nama || t.username}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <span className="font-mono text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">{t.username}</span>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex flex-wrap gap-1.5 items-center">
                            {[...t.classes].sort((a, b) => a.kelas.localeCompare(b.kelas, 'id', { numeric: true })).map(c => (
                              <span key={c.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 group/badge">
                                {c.kelas}
                                <button
                                  onClick={() => handleRemoveClass(c.id)}
                                  className="text-slate-400 hover:text-red-500 transition-colors"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            ))}
                            <motion.button
                              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                              onClick={() => { setAssignTeacher(t); setAssignOpen(true); }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white text-gray-500 border border-dashed border-gray-300 hover:border-slate-400 hover:text-slate-700 transition-colors"
                            >
                              <Plus className="w-3 h-3" /> Kelas
                            </motion.button>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 pr-6">
                          <div className="flex justify-end items-center gap-1">
                            <motion.button
                              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                              onClick={() => openEdit(t)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                              onClick={() => setDeleteDialog({ open: true, id: t.id })}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </motion.div>
    </>
  );
}