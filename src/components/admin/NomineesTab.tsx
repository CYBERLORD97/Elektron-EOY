import { useEffect, useRef, useState } from 'react';
import {
  createNominee,
  deleteNominee,
  getAllNominees,
  updateNominee,
  type NomineeInput,
} from '../../lib/api';
import type { Nominee, NomineeCategory } from '../../lib/types';
import { NomineePhoto } from '../NomineePhoto';
import {
  AdminIcon,
  ConfirmModal,
  SectionTitle,
  adminGhostBtn,
  adminInputCls,
  adminLabelCls,
  adminPanelCls,
  adminPrimaryBtn,
} from './shared';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 10;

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
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => getAllNominees().then(setNominees).catch(() => setNominees([]));
  useEffect(() => {
    load();
  }, []);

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

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle eyebrow="Gallery" title="Nominees" />
        <button type="button" onClick={openNew} className={`${adminPrimaryBtn} mb-6`}>
          <AdminIcon name="plus" className="h-4 w-4" />
          Add nominee
        </button>
      </div>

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
        <div className={`${adminPanelCls} border-dashed px-6 py-14 text-center`}>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-[#8A6D2F]">
            <AdminIcon name="users" className="h-6 w-6" />
          </span>
          <p className="mt-4 text-lg font-semibold tracking-tight text-neutral-900">No nominees yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-black/55">
            Add your first nominee and upload their photograph. They will appear in the public
            gallery as soon as they are active.
          </p>
          <button type="button" onClick={openNew} className={`${adminPrimaryBtn} mt-5`}>
            <AdminIcon name="plus" className="h-4 w-4" />
            Add nominee
          </button>
        </div>
      )}

      {nominees && nominees.length > 0 && (
        <ul className="space-y-3">
          {nominees.map((n) => (
            <li
              key={n.id}
              className={`${adminPanelCls} flex flex-col gap-4 p-4 transition hover:shadow-[0_2px_4px_rgba(23,32,27,0.05),0_14px_36px_rgba(23,32,27,0.08)] sm:flex-row sm:items-center`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/5">
                  <NomineePhoto nominee={n} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold tracking-tight text-neutral-900">{n.full_name}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-semibold text-[#7A5F27]">
                      {n.category === 'male' ? 'Male' : 'Female'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        n.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-black/[0.04] text-black/45'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${n.is_active ? 'bg-emerald-500' : 'bg-black/30'}`} />
                      {n.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {!n.photograph_url && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                        Photo pending
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs text-black/50">
                    {n.department ?? 'No department set'}
                    <span className="text-black/35">. Order {n.display_order}</span>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[80px] sm:pl-0">
                <button
                  type="button"
                  onClick={() => toggleActive(n)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-black/55 transition hover:bg-black/[0.04] hover:text-black"
                  aria-label={n.is_active ? `Deactivate ${n.full_name}` : `Activate ${n.full_name}`}
                >
                  {n.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button type="button" onClick={() => openEdit(n)} className="inline-flex items-center justify-center rounded-lg border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-black/75 shadow-sm transition hover:border-black/20 hover:text-black">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setToDelete(n)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  aria-label={`Remove ${n.full_name}`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Add / Edit form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className={`${adminPanelCls} mt-6 p-6 sm:p-7`}
          aria-label={editing === 'new' ? 'Add nominee' : `Edit ${editing.full_name}`}
        >
          <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
            {editing === 'new' ? 'Add a nominee' : `Edit ${editing.full_name}`}
          </h3>
          <p className="mt-1 text-sm text-black/55">
            {editing === 'new'
              ? 'The nominee will appear in the public gallery once saved as active.'
              : 'Changes take effect as soon as you save.'}
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-[190px_minmax(0,1fr)]">
            <div>
              <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black/[0.03] ring-1 ring-black/5">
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
                className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-semibold text-black/75 shadow-sm transition hover:border-gold hover:bg-gold/10"
              >
                {photoFile || (editing !== 'new' && editing.photograph_url) ? 'Replace photograph' : 'Upload photograph'}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-black/45">
                JPG, PNG or WebP. Keep it under {MAX_MB} MB. Portrait photos display best.
              </p>
              {photoError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {photoError}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="nom-name" className={adminLabelCls}>Full name *</label>
                <input id="nom-name" className={adminInputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="e.g. Adaeze Okafor" required />
              </div>
              <div>
                <label htmlFor="nom-dept" className={adminLabelCls}>Department or designation (optional)</label>
                <input id="nom-dept" className={adminInputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Commercial Banking" />
              </div>
              <div>
                <label htmlFor="nom-category" className={adminLabelCls}>Category *</label>
                <select id="nom-category" className={adminInputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NomineeCategory })}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="nom-order" className={adminLabelCls}>Display order</label>
                  <input id="nom-order" type="number" min={1} className={adminInputCls} value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} />
                </div>
                <div>
                  <span className={adminLabelCls}>Status</span>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black shadow-sm">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 accent-[#003B2D]" />
                    Active in gallery
                  </label>
                </div>
              </div>
              {saveError && (
                <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {saveError}
                </p>
              )}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setEditing(null)} disabled={saving} className={`${adminGhostBtn} flex-1`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${adminPrimaryBtn} flex-1`}>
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
