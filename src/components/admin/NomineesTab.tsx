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
import { ConfirmModal, SectionTitle } from './shared';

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
      setPhotoError(`Photograph is too large — please keep it under ${MAX_MB} MB.`);
      return;
    }
    setPhotoError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setSaveError('Please enter the nominee\u2019s full name.');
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
    'w-full border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/30 focus:border-gold focus:outline-none';
  const labelCls = 'mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]';

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle eyebrow="Gallery" title="Nominees" />
        <button type="button" onClick={openNew} className="btn-gold mb-6 px-5 py-2.5">
          + Add Nominee
        </button>
      </div>

      {saveError && !editing && (
        <p role="alert" className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {saveError}
        </p>
      )}

      {nominees === null && <p className="text-sm text-black/60">Loading nominees…</p>}

      {nominees && nominees.length === 0 && (
        <div className="border border-dashed border-black/10 px-6 py-12 text-center">
          <p className="font-display text-3xl text-black">No nominees yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] text-black/60">
            Add your first nominee and upload their photograph. They will appear in the public
            gallery as soon as they are active.
          </p>
        </div>
      )}

      {nominees && nominees.length > 0 && (
        <ul className="divide-y divide-black/10 border border-black/10 bg-black/[0.04]">
          {nominees.map((n) => (
            <li key={n.id} className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
              <div className="h-[72px] w-14 shrink-0 overflow-hidden border border-black/10">
                <NomineePhoto nominee={n} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-xl text-black">{n.full_name}</p>
                <p className="truncate text-[11px] tracking-[0.08em] text-black/55">
                  {n.category === 'male' ? 'Male' : 'Female'} · {n.department ?? 'No department'} · Order {n.display_order} ·{' '}
                  <span className={n.is_active ? 'text-[#9A7B3F]' : 'text-black/40'}>
                    {n.is_active ? 'Active' : 'Inactive'}
                  </span>
                  {!n.photograph_url && ' · Photo pending'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(n)}
                  className={`hidden border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors sm:block ${
                    n.is_active
                      ? 'border-black/15 text-black/70 hover:border-black/15'
                      : 'border-black/10 text-[#9A7B3F] hover:bg-gold/10'
                  }`}
                  aria-label={n.is_active ? `Deactivate ${n.full_name}` : `Activate ${n.full_name}`}
                >
                  {n.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(n)}
                  className="border border-black/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7B3F] transition-colors hover:bg-gold/10"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setToDelete(n)}
                  className="border border-red-200 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-red-700 transition-colors hover:bg-red-50"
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
          className="mt-6 border border-black/10 bg-black/[0.04] px-5 py-6 sm:px-7"
          aria-label={editing === 'new' ? 'Add nominee' : `Edit ${editing.full_name}`}
        >
          <h3 className="font-display text-2xl text-black">
            {editing === 'new' ? 'Add a nominee' : `Edit — ${editing.full_name}`}
          </h3>

          <div className="mt-5 grid gap-6 md:grid-cols-[180px_1fr]">
            <div>
              <div className="aspect-[3/4] w-full overflow-hidden border border-black/10 bg-white">
                {photoPreview ? (
                  <img src={photoPreview} alt="Nominee photograph preview" className="h-full w-full object-cover object-top" />
                ) : (
                  <div className="flex h-full items-center justify-center px-3 text-center text-[10px] uppercase tracking-[0.24em] text-black/45">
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
                className="mt-3 w-full border border-black/10 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7B3F] hover:bg-gold/10"
              >
                {photoFile || (editing !== 'new' && editing.photograph_url) ? 'Replace photograph' : 'Upload photograph'}
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-black/45">JPG, PNG or WebP · under {MAX_MB} MB. Portrait crops display best.</p>
              {photoError && (
                <p role="alert" className="mt-2 text-[11px] text-red-700">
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
                <label htmlFor="nom-dept" className={labelCls}>Department / designation (optional)</label>
                <input id="nom-dept" className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Commercial Banking" />
              </div>
              <div>
                <label htmlFor="nom-category" className={labelCls}>Category *</label>
                <select id="nom-category" className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NomineeCategory })}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="nom-order" className={labelCls}>Display order</label>
                  <input id="nom-order" type="number" min={1} className={inputCls} value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} />
                </div>
                <div>
                  <span className={labelCls}>Status</span>
                  <label className="flex items-center gap-2.5 border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 accent-[#B99A55]" />
                    Active in gallery
                  </label>
                </div>
              </div>
              {saveError && (
                <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
                  {saveError}
                </p>
              )}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setEditing(null)} disabled={saving} className="flex-1 border border-black/15 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/80 hover:border-black/15">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-gold flex-1 px-4 py-3">
                  {saving ? 'Saving…' : editing === 'new' ? 'Add Nominee' : 'Save Changes'}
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
