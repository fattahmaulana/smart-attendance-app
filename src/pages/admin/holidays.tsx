import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Card, CardContent } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Plus, Trash2, CalendarOff } from 'lucide-react';
import { motion } from 'motion/react';

type Holiday = { id: string; date: string; description: string };

export default function AdminHolidays() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchHolidays = async () => {
    setIsLoading(true);
    try { const r = await fetch('/api/admin/holidays'); if (r.ok) setHolidays(await r.json()); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetchHolidays(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true);
    try {
      const r = await fetch('/api/admin/holidays', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (r.ok) { toast.success('Hari libur berhasil ditambahkan'); setShowForm(false); setForm({ date: '', description: '' }); fetchHolidays(); }
      else { const err = await r.json(); toast.error(err.error || 'Gagal menambahkan'); }
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus hari libur ini?')) return;
    const r = await fetch(`/api/admin/holidays/${id}`, { method: 'DELETE' });
    if (r.ok) { toast.success('Hari libur dihapus'); fetchHolidays(); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#09090B]">Kalender Hari Libur</h1>
          <p className="text-[#71717A] mt-1 text-sm">Hari libur tidak dihitung sebagai Alpa</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2 bg-[#09090B] hover:bg-[#09090B]/90 text-white">
          <Plus className="w-4 h-4" /> Tambah Libur
        </Button>
      </div>

      {showForm && (
        <Card className="border-[#E4E4E7] shadow-none rounded-xl bg-white">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label>Tanggal</Label>
                <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required className="border-[#E4E4E7]" />
              </div>
              <div className="flex-[2] space-y-2">
                <Label>Deskripsi</Label>
                <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Contoh: Hari Kemerdekaan RI" required className="border-[#E4E4E7]" />
              </div>
              <Button type="submit" disabled={submitting} className="bg-[#1e3a5f] hover:bg-[#1e3a5f]/90 text-white h-10">
                {submitting ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-[#E4E4E7] shadow-none rounded-xl bg-white">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-[#F9FAFB]">
              <TableRow className="border-[#E4E4E7]">
                <TableHead className="text-xs font-medium text-[#71717A]">Tanggal</TableHead>
                <TableHead className="text-xs font-medium text-[#71717A]">Deskripsi</TableHead>
                <TableHead className="text-xs font-medium text-[#71717A] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}><TableCell colSpan={3}><div className="h-5 bg-[#F4F4F5] rounded animate-pulse" /></TableCell></TableRow>
              )) : holidays.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-14 text-[#71717A]">
                  <CalendarOff className="w-8 h-8 mx-auto mb-2 opacity-20" /><p className="text-sm">Belum ada hari libur terdaftar.</p>
                </TableCell></TableRow>
              ) : holidays.map(h => (
                <TableRow key={h.id} className="border-[#E4E4E7] hover:bg-[#FAFAFA]">
                  <TableCell className="text-sm font-medium text-[#09090B] font-mono">{format(new Date(h.date), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="text-sm text-[#71717A]">{h.description}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(h.id)} className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </motion.div>
  );
}
