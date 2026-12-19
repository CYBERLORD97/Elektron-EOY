import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createNominee,
  deleteNominee,
  getAllNominees,
  updateNominee,
  type NomineeInput,
} from '../../lib/api';
import type { Nominee, NomineeCategory } from '../../lib/types';
import { AdminIcon, ConfirmModal, SectionTitle } from './shared';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 10;

const CARD =
  'rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)]';
const BLACK_PILL =
  'inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50';
const GHOST_PILL =
  'inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99] disabled:opacity-50';
const AVATAR_TONES = [
  'bg-[#D9F5E5] text-[#15945B]',
  'bg-[#E4E0FA] text-[#6D5BD0]',
  'bg-[#FFE8D1] text-[#D97B29]',
  'bg-[#F5EACC] text-[#9A7B3F]',
];

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

interface FormState {
  full_name: string;
  department: string;
  category: NomineeCategory;
  display_order: number;
  is_active: boolean;
}

export function NomineesTab() {
  const [nominees, setNominees] = useState<Nominee[] | null>(null);
  const [editing, setEditing] = useState<Nominee | 'new' | null>(null);
  const [form, setForm] = useState<FormState>({ full_name: '', department: '', category: 'female', display_order: 1, is_active: true });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Nominee | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NomineeCategory>('all');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => getAllNominees().then(setNominees).catch(() => setNominees([]));
  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const all = nominees ?? [];
    const q = search.trim().toLowerCase();
    return all.filter((n) => {
      if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        n.full_name.toLowerCase().includes(q) ||
        (n.department ?? '').toLowerCase().includes(q)
      );
    });
  }, [nominees, search, categoryFilter]);

  function openNew() {
    const next = (nominees?.length ?? 0) + 1;
    setForm({ full_name: '', department: '', category: 'female', display_order: next, is_active: true });
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoError(null);
    setSaveError(null);
    setEditing('new');
  }

  function openEdit(n: Nominee) {
    setForm({
      full_name: n.full_name,
      department: n.department ?? '',
      category: n.category ?? 'female',
      display_order: n.display_order,
      is_active: n.is_active,
    });
    setPhotoFile(null);
    setPhotoPreview(n.photograph_url);
    setPhotoError(null);
    setSaveError(null);
    setEditing(n);
  }

  function handlePhoto(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG or WebP photograph.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setPhotoError(`Photograph is too large. Please keep it under ${MAX_MB} MB.`);
      return;
    }
    setPhotoError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setSaveError('Please enter the nominee’s full name.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const input: NomineeInput = {
      full_name: form.full_name.trim(),
      department: form.department.trim() || null,
      category: form.category,
      display_order: Number(form.display_order) || 1,
      is_active: form.is_active,
      photoFile,
    };
    try {
      if (editing === 'new') await createNominee(input);
      else if (editing) await updateNominee(editing.id, input);
      setEditing(null);
      await load();
    } catch {
      setSaveError('Could not save this nominee. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteNominee(toDelete.id);
      setToDelete(null);
      await load();
    } catch {
      setSaveError('Could not remove this nominee.');
    } finally {
      setDeleting(false);
    }
  }

  async function toggleActive(n: Nominee) {
    try {
      await updateNominee(n.id, {
        full_name: n.full_name,
        department: n.department,
        category: n.category,
        display_order: n.display_order,
        is_active: !n.is_active,
      });
      await load();
    } catch {
      setSaveError('Could not update this nominee.');
    }
  }

  const inputCls =
    'w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-sm text-black shadow-sm placeholder:text-black/30 focus:border-forest/40 focus:outline-none focus:ring-4 focus:ring-forest/5';
  const labelCls = 'mb-1.5 block text-[12px] font-semibold text-black/55';

  const addButton = (
    <button type="button" onClick={openNew} className={BLACK_PILL}>
      <AdminIcon name="plus" className="h-4 w-4" />
      Add nominee
    </button>
  );

  return (
    <div>
      <SectionTitle eyebrow="Gallery" title="Nominees" />

      {saveError && !editing && (
        <p role="alert" className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {saveError}
        </p>
      )}

      {nominees === null && (
        <div className="flex items-center gap-3 text-sm text-black/55" aria-busy="true">
          <span className="block h-5 w-5 animate-spin rounded-full border-2 border-black/10 border-t-gold" />
          Loading nominees…
        </div>
      )}

      {nominees && nominees.length === 0 && (
        <div className={`${CARD} px-6 py-14 text-center`}>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D9F5E5] text-[#15945B]">
            <AdminIcon name="users" className="h-6 w-6" />
          </span>
          <p className="mt-4 text-lg font-bold tracking-tight text-neutral-900">No nominees yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-black/55">
            Add your first nominee and upload their photograph. They will appear in the public
            gallery as soon as they are active.
          </p>
          <div className="mt-5 flex justify-center">{addButton}</div>
        </div>
      )}

      {nominees && nominees.length > 0 && (
        <div className={`${CARD} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-3 px-5 pb-4 pt-5 sm:px-6">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35">
                <AdminIcon name="search" className="h-4 w-4" />
              </span>
              <label className="sr-only" htmlFor="nominee-search">Search nominees</label>
              <input
                id="nominee-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a name or department…"
                className="w-full rounded-xl border border-transparent bg-black/[0.03] py-2.5 pl-10 pr-3.5 text-sm text-black placeholder:text-black/40 transition focus:border-black/10 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2.5">
              <label className="sr-only" htmlFor="nominee-category-filter">Filter by category</label>
              <select
                id="nominee-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | NomineeCategory)}
                className="rounded-full border border-black/[0.08] bg-white px-4 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm focus:border-forest/40 focus:outline-none"
              >
                <option value="all">All categories</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              {addButton}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="bg-[#F7F8F7] text-[11px] font-semibold uppercase tracking-[0.14em] text-black/40">
                  <th className="px-6 py-3 font-semibold">Nominee</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Order</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-black/50">
                      No nominees match your search.
                    </td>
                  </tr>
                )}
                {visible.map((n, i) => (
                  <tr key={n.id} className="border-t border-black/[0.04] transition hover:bg-black/[0.015]">
                    <td className="px-6 py-3.5">
                      <span className="flex items-center gap-3">
                        {n.photograph_url ? (
                          <img src={n.photograph_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
                        ) : (
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${AVATAR_TONES[i % AVATAR_TONES.length]}`}>
                            {initialsOf(n.full_name)}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-neutral-900">{n.full_name}</span>
                          <span className="block truncate text-xs text-black/45">
                            {n.department ?? 'No department set'}
                            {!n.photograph_url && ', photo pending'}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${n.category === 'male' ? 'bg-[#E4E0FA] text-[#5B4BC4]' : 'bg-[#F5EACC] text-[#8A6D2F]'}`}>
                        {n.category === 'male' ? 'Male' : 'Female'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${n.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                        {n.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-sm tabular-nums text-black/55">{n.display_order}</td>
                    <td className="px-6 py-3.5">
                      <span className="flex items-center justify-end gap-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleActive(n)}
                          className="rounded-full px-3 py-1.5 text-[13px] font-medium text-black/45 transition hover:bg-black/[0.04] hover:text-black"
                          aria-label={n.is_active ? `Deactivate ${n.full_name}` : `Activate ${n.full_name}`}
                        >
                          {n.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(n)}
                          className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-black/75 transition hover:bg-black/[0.04] hover:text-black"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(n)}
                          className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-red-500 transition hover:bg-red-50"
                          aria-label={`Remove ${n.full_name}`}
                        >
                          Remove
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-black/[0.05] px-6 py-4 text-xs text-black/45">
            Showing {visible.length} of {nominees.length} nominees
          </div>
        </div>
      )}

      {/* Add / Edit form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className={`${CARD} mt-6 p-6 sm:p-7`}
          aria-label={editing === 'new' ? 'Add nominee' : `Edit ${editing.full_name}`}
        >
          <h3 className="text-lg font-bold tracking-tight text-neutral-900">
            {editing === 'new' ? 'Add a nominee' : `Edit ${editing.full_name}`}
          </h3>
          <p className="mt-1 text-sm text-black/55">
            {editing === 'new'
              ? 'The nominee will appear in the public gallery once saved as active.'
              : 'Changes take effect as soon as you save.'}
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-[190px_minmax(0,1fr)]">
            <div>
              <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black/[0.03] ring-1 ring-black/[0.05]">
                {photoPreview ? (
                  <img src={photoPreview} alt="Nominee photograph preview" className="h-full w-full object-cover object-top" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center text-xs font-medium text-black/40">
                    <AdminIcon name="users" className="h-6 w-6" />
                    No photograph
                  </div>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handlePhoto(e.target.files?.[0])}
                aria-label="Upload nominee photograph"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-3 w-full rounded-full border border-black/[0.08] bg-white px-4 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm transition hover:border-black/20 hover:text-black"
              >
                {photoFile || (editing !== 'new' && editing.photograph_url) ? 'Replace photograph' : 'Upload photograph'}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-black/45">
                JPG, PNG or WebP, under {MAX_MB} MB. Portrait crops display best.
              </p>
              {photoError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                  {photoError}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="nom-name" className={labelCls}>Full name *</label>
                <input id="nom-name" className={inputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="e.g. Adaeze Okafor" required />
              </div>
              <div>
                <label htmlFor="nom-dept" className={labelCls}>Department or designation (optional)</label>
                <input id="nom-dept" className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Commercial Banking" />
              </div>
              <div>
                <label htmlFor="nom-category" className={labelCls}>Category *</label>
                <select id="nom-category" className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NomineeCategory })}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="nom-order" className={labelCls}>Display order</label>
                  <input id="nom-order" type="number" min={1} className={inputCls} value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} />
                </div>
                <div>
                  <span className={labelCls}>Status</span>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-sm text-black shadow-sm">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 accent-[#003B2D]" />
                    Active in gallery
                  </label>
                </div>
              </div>
              {saveError && (
                <p role="alert" className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {saveError}
                </p>
              )}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setEditing(null)} disabled={saving} className={`${GHOST_PILL} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${BLACK_PILL} flex-1`}>
                  {saving ? 'Saving…' : editing === 'new' ? 'Add nominee' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <ConfirmModal
        open={!!toDelete}
        title="Remove this nominee?"
        body={`${toDelete?.full_name ?? ''} will be permanently removed from the gallery, and any votes cast for them will be deleted. This cannot be undone.`}
        confirmLabel="Remove Nominee"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
