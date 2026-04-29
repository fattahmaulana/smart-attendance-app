import React, { useState, useEffect, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  ColumnDef,
  SortingState
} from '@tanstack/react-table';
import { toast } from 'sonner';
import Papa from 'papaparse';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Label } from '@/src/components/ui/label';
import {
  Upload, Plus, Search, Trash2, Edit, ChevronDown, ChevronUp,
  ChevronsUpDown, FileX, X, AlertCircle, Users, GraduationCap,
  BookOpen, UserPlus, School
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Student = {
  id: string;
  nis: string;
  nama_siswa: string;
  kelas: string;
  keterangan: string | null;
  status: string | null;
};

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
              <h2 className="text-base font-semibold text-gray-900">Hapus Data Siswa?</h2>
              <p className="text-sm text-gray-500">Tindakan ini tidak dapat dibatalkan. Data siswa akan dihapus secara permanen.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={isLoading} className="flex-1 rounded-xl border-gray-200 h-10">Batal</Button>
              <button
                onClick={onConfirm} disabled={isLoading}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-xl h-10 text-sm font-medium transition-colors"
              >
                {isLoading ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Add/Edit Student Drawer ──
function StudentDrawer({ isOpen, onClose, editingStudent, onSuccess }: any) {
  const [formData, setFormData] = useState({ nis: '', nama_siswa: '', kelas: '', keterangan: '', status: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingStudent) {
      setFormData({
        nis: editingStudent.nis,
        nama_siswa: editingStudent.nama_siswa,
        kelas: editingStudent.kelas,
        keterangan: editingStudent.keterangan || '',
        status: editingStudent.status || ''
      });
    } else {
      setFormData({ nis: '', nama_siswa: '', kelas: '', keterangan: '', status: '' });
    }
  }, [editingStudent, isOpen]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const url = editingStudent ? `/api/admin/students/${editingStudent.id}` : '/api/admin/students';
    const method = editingStudent ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData)
      });
      if (res.ok) {
        toast.success(editingStudent ? 'Data siswa diperbarui' : 'Siswa berhasil ditambahkan');
        onClose(); onSuccess();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Gagal menyimpan data');
      }
    } catch {
      toast.error('Terjadi kesalahan server');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    { id: 'nis', label: 'NIS', placeholder: 'Contoh: 2024001', required: true, type: 'text' },
    { id: 'nama_siswa', label: 'Nama Lengkap', placeholder: 'Nama lengkap siswa', required: true, type: 'text' },
    { id: 'kelas', label: 'Kelas', placeholder: 'Contoh: X IPA 1', required: true, type: 'text' },
    { id: 'keterangan', label: 'Keterangan', placeholder: 'Catatan tambahan (opsional)', required: false, type: 'text' },
    { id: 'status', label: 'Status', placeholder: 'Status siswa (opsional)', required: false, type: 'text' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={onClose}
          />
          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[420px] bg-white shadow-2xl flex flex-col"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center">
                  {editingStudent ? <Edit className="w-4 h-4 text-white" /> : <UserPlus className="w-4 h-4 text-white" />}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">
                    {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {editingStudent ? `Mengubah data: ${editingStudent.nama_siswa}` : 'Isi formulir di bawah ini'}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
              <div className="px-6 py-5 space-y-4 flex-1">
                {fields.map((field, idx) => (
                  <motion.div
                    key={field.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                    className="space-y-1.5"
                  >
                    <Label htmlFor={field.id} className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </Label>
                    <Input
                      id={field.id}
                      type={field.type}
                      value={(formData as any)[field.id]}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, [field.id]: e.target.value })
                      }
                      placeholder={field.placeholder}
                      required={field.required}
                      className="h-10 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus-visible:ring-slate-400 text-sm transition-colors placeholder:text-gray-400"
                    />
                  </motion.div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 space-y-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  {isSubmitting ? 'Menyimpan...' : editingStudent ? 'Simpan Perubahan' : 'Tambah Siswa'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-10 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors"
                >
                  Batal
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Class Filter Pills ──
function ClassPill({ label, active, count, onClick }: any) {
  return (
    <motion.button
      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border flex items-center gap-1.5 ${
        active ? 'bg-slate-800 text-white border-slate-800 shadow-sm' : 'bg-white text-gray-600 border-gray-200 hover:border-slate-400'
      }`}
    >
      {label}
      <span className={`text-[10px] font-bold px-1 py-0.5 rounded-md ${active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
        {count}
      </span>
    </motion.button>
  );
}

// ── Sort Header ──
function SortHeader({ column, label }: any) {
  return (
    <button
      onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      className="flex items-center gap-1 text-gray-500 hover:text-gray-900 font-medium text-xs uppercase tracking-wide transition-colors"
    >
      {label}
      {column.getIsSorted() === 'asc'
        ? <ChevronUp className="w-3.5 h-3.5" />
        : column.getIsSorted() === 'desc'
          ? <ChevronDown className="w-3.5 h-3.5" />
          : <ChevronsUpDown className="w-3 h-3 opacity-50" />
      }
    </button>
  );
}

// ── Main Page ──
export default function AdminStudents() {
  const [data, setData] = useState<Student[]>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/students');
      if (res.ok) setData(await res.json());
    } catch { toast.error('Gagal memuat data siswa'); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetchStudents(); }, []);

  const classCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach(s => { counts[s.kelas] = (counts[s.kelas] || 0) + 1; });
    return counts;
  }, [data]);

  const uniqueClasses = useMemo(() =>
    Object.keys(classCounts).sort((a, b) =>
      a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
    ), [classCounts]);

  const filteredData = useMemo(() => {
    if (classFilter === 'all') return data;
    return data.filter(s => s.kelas === classFilter);
  }, [data, classFilter]);

  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/students/${deleteDialog.id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('Siswa berhasil dihapus'); fetchStudents(); }
      else toast.error('Gagal menghapus siswa');
    } catch { toast.error('Terjadi kesalahan server'); }
    finally { setIsDeleting(false); setDeleteDialog({ open: false, id: null }); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/^\uFEFF/, ''),
      complete: async (results) => {
        const students = (results.data as any[]).map(row => ({
          nis: row.nis || row.nisn || '',
          nama_siswa: row.nama_siswa || row.nama || row.name || '',
          kelas: row.kelas || row.class || '',
          keterangan: row.keterangan || '',
          status: row.status || ''
        })).filter(s => s.nis && s.nama_siswa && s.kelas);

        if (!students.length) {
          toast.error('Format CSV tidak valid', { description: 'Pastikan ada kolom nis, nama_siswa, dan kelas' });
          return;
        }
        const tid = toast.loading(`Mengimpor ${students.length} data...`);
        try {
          const res = await fetch('/api/admin/students/import', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ students })
          });
          const d = await res.json();
          if (res.ok) { toast.success(`Berhasil mengimpor ${d.imported} siswa`, { id: tid }); fetchStudents(); }
          else toast.error('Gagal mengimpor data', { id: tid });
        } catch { toast.error('Terjadi kesalahan server', { id: tid }); }
      }
    });
    e.target.value = '';
  };

  const openDrawer = (student?: Student) => {
    setEditingStudent(student || null);
    setIsDrawerOpen(true);
  };

  const columns = useMemo<ColumnDef<Student>[]>(() => [
    {
      accessorKey: 'nis',
      header: ({ column }: any) => <SortHeader column={column} label="NIS" />,
      cell: ({ getValue }: any) => <span className="font-mono text-xs font-medium text-gray-700">{getValue()}</span>
    },
    {
      accessorKey: 'nama_siswa',
      header: ({ column }: any) => <SortHeader column={column} label="Nama Siswa" />,
      cell: ({ getValue }: any) => <span className="font-semibold text-gray-900 text-sm">{getValue()}</span>
    },
    {
      accessorKey: 'kelas',
      header: () => <span className="text-xs uppercase tracking-wide text-gray-500 font-medium">Kelas</span>,
      cell: ({ getValue }: any) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-xs font-medium">
          <GraduationCap className="w-3 h-3" />
          {getValue()}
        </span>
      )
    },

    {
      id: 'actions',
      header: () => <span className="text-xs uppercase tracking-wide text-gray-500 font-medium">Aksi</span>,
      cell: ({ row }: any) => (
        <div className="flex items-center gap-1">
          <motion.button
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            onClick={() => openDrawer(row.original)}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Edit className="w-3.5 h-3.5" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            onClick={() => setDeleteDialog({ open: true, id: row.original.id })}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      )
    }
  ], []);

  const table = useReactTable({
    data: filteredData, columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    initialState: { pagination: { pageSize: 10 } }
  });

  return (
    <>
      <DeleteDialog
        isOpen={deleteDialog.open}
        onClose={() => !isDeleting && setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
      <StudentDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        editingStudent={editingStudent}
        onSuccess={fetchStudents}
      />

      <div className="space-y-6">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                <School className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Manajemen Siswa</h1>
            </div>
            <p className="text-gray-500 text-sm ml-10">{data.length} siswa terdaftar · Kelola dan import via CSV</p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <input type="file" accept=".csv" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="outline" className="gap-2 border-gray-200 rounded-xl h-9 text-sm font-medium">
                  <Upload className="w-4 h-4" /> Import CSV
                </Button>
              </motion.div>
            </div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button onClick={() => openDrawer()} className="gap-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl h-9 text-sm font-medium border-0">
                <Plus className="w-4 h-4" /> Tambah Siswa
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* ── Table Card ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
        >
          {/* Toolbar */}
          <div className="px-6 py-4 border-b border-gray-100 space-y-3">
            {/* Search */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={globalFilter ?? ''}
                  onChange={e => setGlobalFilter(e.target.value)}
                  placeholder="Cari NIS atau nama siswa..."
                  className="w-full pl-9 pr-4 h-9 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-gray-700 placeholder:text-gray-400 transition-colors"
                />
              </div>
              <p className="text-xs text-gray-400 whitespace-nowrap hidden sm:block">
                {table.getRowModel().rows.length} dari {filteredData.length} data
              </p>
            </div>

            {/* Class Filter Pills */}
            {uniqueClasses.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <ClassPill
                  label="Semua Kelas"
                  count={data.length}
                  active={classFilter === 'all'}
                  onClick={() => setClassFilter('all')}
                />
                {uniqueClasses.map(kelas => (
                  <ClassPill
                    key={kelas}
                    label={kelas}
                    count={classCounts[kelas]}
                    active={classFilter === kelas}
                    onClick={() => setClassFilter(kelas)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow className="border-gray-100 hover:bg-transparent bg-gray-50/70">
                  {table.getHeaderGroups().map(hg => hg.headers.map(header => (
                    <TableHead key={header.id} className="py-3 px-4 first:pl-6 last:pr-6">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  )))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i} className="border-gray-100">
                      {columns.map((_, j) => (
                        <TableCell key={j} className="py-3 px-4 first:pl-6 last:pr-6">
                          <div className="h-4 bg-gray-100 rounded-md animate-pulse" style={{ width: `${50 + Math.random() * 40}%`, animationDelay: `${i * 80}ms` }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : table.getRowModel().rows.length ? (
                  <AnimatePresence>
                    {table.getRowModel().rows.map((row, idx) => (
                      <motion.tr
                        key={row.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.02 }}
                        className="border-gray-100 hover:bg-gray-50/80 transition-colors group"
                      >
                        {row.getVisibleCells().map(cell => (
                          <TableCell key={cell.id} className="py-3 px-4 first:pl-6 last:pr-6">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="py-16 text-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center gap-3 text-gray-400"
                      >
                        <FileX className="w-10 h-10 opacity-30" />
                        <div>
                          <p className="text-sm font-semibold text-gray-600">Tidak ada data siswa</p>
                          <p className="text-xs text-gray-400 mt-0.5">Tambah siswa atau import lewat CSV</p>
                        </div>
                      </motion.div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-500">
              Halaman <span className="font-semibold text-gray-700">{table.getState().pagination.pageIndex + 1}</span> dari {table.getPageCount()}
            </p>
            <div className="flex gap-2">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button
                  variant="outline" size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="text-xs h-8 rounded-lg border-gray-200"
                >
                  Sebelumnya
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button
                  variant="outline" size="sm"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="text-xs h-8 rounded-lg border-gray-200"
                >
                  Berikutnya
                </Button>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}