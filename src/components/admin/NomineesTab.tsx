import { useEffect, useRef, useState } from 'react';
import {
  createNominee,
  deleteNominee,
  getAllNominees,
  getResults,
  updateNominee,
  type NomineeInput,
} from '../../lib/api';
import type { Nominee, NomineeCategory } from '../../lib/types';
import { NomineePhoto } from '../NomineePhoto';
import { ConfirmModal, SectionTitle } from './shared';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 10;

const SLOT_X = [0, 29.5, 45.2, 45.1, 38, 30];
const SLOT_SCALE = [1.08, 0.952, 0.842, 0.727, 0.64, 0.588];
const SLOT_BLUR = [0, 1.8, 3.8, 5.8, 6.5, 6.5];

function pad(n: number) {
  return String(n).padStart(2, '0');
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
  const [votesMap, setVotesMap] = useState<Map<string, number>>(new Map());
  const fileRef = useRef<HTMLInputElement>(null);

  // Runway carousel state
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stageHover, setStageHover] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);
  const dragEndAt = useRef(0);

  const load = () => {
    getAllNominees().then(setNominees).catch(() => setNominees([]));
    getResults()
      .then((rows) => setVotesMap(new Map(rows.map((r) => [r.nominee_id, r.votes]))))
      .catch(() => {});
  };
  useEffect(() => {
    load();
  }, []);

  const count = nominees?.length ?? 0;
  const active = count > 0 ? nominees![Math.min(activeIndex, count - 1)] : null;

  const next = () => {
    if (count > 1) setActiveIndex((i) => (i + 1) % count);
  };
  const prev = () => {
    if (count > 1) setActiveIndex((i) => (i - 1 + count) % count);
  };

  // Autoplay every 5 seconds, pausing on hover, drag, popup, toggle or reduced motion
  useEffect(() => {
    if (paused || stageHover || dragging || viewing || reducedMotion || count <= 1) return;
    const id = window.setTimeout(() => setActiveIndex((i) => (i + 1) % count), 5000);
    return () => window.clearTimeout(id);
  }, [paused, stageHover, dragging, viewing, reducedMotion, count, activeIndex]);

  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewing(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing]);

  function handleFigureClick(index: number, offset: number) {
    if (Date.now() - dragEndAt.current < 200) return;
    if (offset === 0) setViewing(true);
    else setActiveIndex(index);
  }

  function onStagePointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
    dragMoved.current = false;
    setDragging(true);
  }

  function onStagePointerMove(e: React.PointerEvent) {
    if (dragStartX.current === null || count <= 1) return;
    const dx = e.clientX - dragStartX.current;
    if (Math.abs(dx) >= 70) {
      dragMoved.current = true;
      if (dx < 0) next();
      else prev();
      dragStartX.current = e.clientX;
    }
  }

  function endDrag() {
    if (dragStartX.current !== null && dragMoved.current) dragEndAt.current = Date.now();
    dragStartX.current = null;
    dragMoved.current = false;
    setDragging(false);
  }

  function openNew() {
    const nextOrder = (nominees?.length ?? 0) + 1;
    setForm({ full_name: '', department: '', category: 'female', display_order: nextOrder, is_active: true });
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
    window.setTimeout(
      () => document.getElementById('nominee-form')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }),
      60,
    );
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
    'w-full border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/30 focus:border-gold focus:outline-none';
  const labelCls = 'mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]';

  const details: [string, string][] = active
    ? [
        ['Category', active.category === 'male' ? 'Male' : 'Female'],
        ['Department', active.department ?? 'Not set'],
        ['Status', active.is_active ? 'Active in gallery' : 'Hidden from gallery'],
        ['Display order', String(active.display_order)],
        ['Votes', String(votesMap.get(active.id) ?? 0)],
        ['Photograph', active.photograph_url ? 'Uploaded' : 'Not uploaded yet'],
      ]
    : [];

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

      {nominees && nominees.length > 0 && active && (
        <div className="overflow-hidden border border-black/10 bg-white">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Stage */}
            <div className="relative flex min-w-0 flex-col">
              <div className="flex items-end justify-between gap-4 px-6 pt-6 sm:px-8">
                <div className="min-w-0">
                  <h3 key={active.id} className="animate-fade-in truncate text-[26px] font-medium leading-tight tracking-tight text-neutral-900 sm:text-3xl">
                    {active.full_name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-black/50">
                    Nominee {pad(activeIndex + 1)} of {pad(count)}. Drag to browse, tap the front portrait to view.
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-black/40">
                  {active.category === 'male' ? 'Male category' : 'Female category'}
                </span>
              </div>

              <div
                className={`relative h-[380px] touch-pan-y select-none overflow-hidden sm:h-[430px] ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                role="region"
                aria-roledescription="carousel"
                aria-label="Nominee portraits, use arrow keys or drag to change nominee"
                tabIndex={0}
                onPointerDown={onStagePointerDown}
                onPointerMove={onStagePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onPointerLeave={() => {
                  endDrag();
                  setStageHover(false);
                }}
                onPointerEnter={() => setStageHover(true)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    next();
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    prev();
                  }
                }}
              >
                {nominees.map((nom, i) => {
                  let d = i - activeIndex;
                  if (count > 1) {
                    if (d > count / 2) d -= count;
                    if (d < -count / 2) d += count;
                  }
                  const ad = Math.min(Math.abs(d), 5);
                  const slotX = SLOT_X[ad] * Math.sign(d || 1);
                  const opacity = ad <= 3 ? 1 : ad === 4 ? 0.16 : 0;
                  return (
                    <div
                      key={nom.id}
                      aria-hidden={ad > 2 || undefined}
                      className="absolute bottom-8"
                      style={{
                        left: `calc(50% + ${slotX}%)`,
                        transform: `translateX(-50%) translateY(${-ad * 14}px) scale(${SLOT_SCALE[ad]})`,
                        transformOrigin: '50% 100%',
                        filter: SLOT_BLUR[ad] > 0 ? `blur(${SLOT_BLUR[ad]}px)` : undefined,
                        opacity,
                        zIndex: 1000 - ad * 60,
                        pointerEvents: ad <= 3 ? 'auto' : 'none',
                        transition: dragging
                          ? 'none'
                          : 'transform 0.9s cubic-bezier(.22,1,.36,1), filter 0.9s cubic-bezier(.22,1,.36,1), opacity 0.9s cubic-bezier(.22,1,.36,1)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-3 left-1/2 h-5 w-[130%] -translate-x-1/2 rounded-[50%] bg-black/20 blur-md"
                      />
                      <div className="relative aspect-[3/4] h-[300px] overflow-hidden bg-[#F3EFE6] sm:h-[350px]">
                        <NomineePhoto nominee={nom} />
                        <button
                          type="button"
                          onClick={() => handleFigureClick(i, d)}
                          aria-label={d === 0 ? `View ${nom.full_name}` : `Show ${nom.full_name}`}
                          tabIndex={ad > 2 ? -1 : 0}
                          className="absolute inset-0 z-10 cursor-pointer rounded-none bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
                        />
                      </div>
                    </div>
                  );
                })}

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-5 z-[1200] hidden text-[10px] font-semibold uppercase tracking-[0.24em] text-black/35 sm:block"
                >
                  Drag to browse
                </span>

                {/* View popup */}
                {viewing && (
                  <div
                    className="absolute inset-0 z-[1400] bg-white"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`View ${active.full_name}`}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) setViewing(false);
                    }}
                  >
                    <div className="flex items-start justify-between gap-4 px-6 pt-5 sm:px-8">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-black/45 tabular-nums">
                          Nominee {pad(activeIndex + 1)}
                        </p>
                        <p className="truncate text-lg font-medium tracking-tight text-neutral-900">{active.full_name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewing(false)}
                        aria-label="Close"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-black/20 text-lg leading-none text-neutral-900 transition duration-500 hover:rotate-90 hover:border-neutral-900"
                      >
                        ×
                      </button>
                    </div>
                    <div className="flex items-end justify-center pb-10 pt-4" onClick={() => setViewing(false)}>
                      <div className="animate-fade-up relative aspect-[3/4] h-[290px] overflow-hidden bg-[#F3EFE6] sm:h-[330px]">
                        <NomineePhoto nominee={active} />
                      </div>
                    </div>
                    <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-black/40">
                      Tap outside to close
                    </p>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center gap-3 px-5 pb-6 pt-1 sm:px-7">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous nominee"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-neutral-900 transition hover:bg-black/[0.04] active:scale-90"
                >
                  <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M25 7H1M7 1L1 7l6 6" />
                  </svg>
                </button>

                <div className="flex min-w-0 flex-1 items-start gap-1.5">
                  {nominees.map((nom, i) => {
                    const current = i === activeIndex;
                    const past = i < activeIndex;
                    return (
                      <button
                        key={nom.id}
                        type="button"
                        onClick={() => setActiveIndex(i)}
                        aria-current={current}
                        aria-label={`Nominee ${pad(i + 1)}: ${nom.full_name}`}
                        className={`group flex h-11 min-w-[14px] flex-col justify-start gap-2 text-left transition-all duration-500 ${
                          current ? 'flex-[0_0_120px] text-neutral-900 sm:flex-[0_0_180px]' : 'flex-[0_1_40px] text-black/45 hover:text-neutral-900'
                        }`}
                      >
                        <span className="block h-[2px] w-full overflow-hidden bg-black/[0.12]">
                          {current ? (
                            <span
                              key={activeIndex}
                              className="animate-runway-fill block h-full w-full bg-neutral-900"
                              style={{ animationPlayState: paused || stageHover || viewing ? 'paused' : 'running' }}
                            />
                          ) : (
                            <span className="block h-full w-full origin-left bg-neutral-900" style={{ transform: past ? 'scaleX(1)' : 'scaleX(0)', opacity: past ? 0.35 : 1 }} />
                          )}
                        </span>
                        <span className="block w-full truncate whitespace-nowrap text-[10px] tracking-[0.18em] tabular-nums">
                          {pad(i + 1)}
                          {current && <span className="normal-case tracking-normal">&nbsp;&nbsp;{nom.full_name}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  aria-label={paused ? 'Play carousel' : 'Pause carousel'}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-neutral-900 transition hover:bg-black/[0.04] active:scale-90"
                >
                  {paused ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" /></svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={next}
                  aria-label="Next nominee"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-neutral-900 transition hover:bg-black/[0.04] active:scale-90"
                >
                  <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 7h24M19 1l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Detail panel */}
            <aside className="flex min-w-0 flex-col border-t border-black/10 lg:border-l lg:border-t-0" aria-label="Nominee details">
              <div className="flex items-baseline justify-between gap-3 px-6 pb-2 pt-6">
                <h3 className="text-lg font-medium tracking-tight text-neutral-900">Nominee details</h3>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-black/45">
                  {count} {count === 1 ? 'nominee' : 'nominees'}
                </span>
              </div>

              <div key={active.id} className="animate-fade-in px-6">
                {details.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 border-t border-black/10 py-3.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-black/45">{label}</span>
                    <span className="text-right text-[13px] font-medium text-neutral-900">{value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-auto px-6 pb-6 pt-5">
                <p className="border-t border-black/10 pt-4 text-[11px] leading-relaxed text-black/50">
                  {active.is_active
                    ? 'This nominee is visible in the public gallery and can receive votes while voting is open.'
                    : 'This nominee is hidden from the public gallery and cannot receive votes.'}
                </p>
                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => openEdit(active)}
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-neutral-900 px-5 text-[13px] font-medium text-white transition hover:-translate-y-0.5"
                  >
                    Edit nominee
                    <svg width="22" height="12" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 7h24M19 1l6 6-6 6" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(active)}
                    aria-label={active.is_active ? `Deactivate ${active.full_name}` : `Activate ${active.full_name}`}
                    className="h-12 w-full rounded-full border border-black/15 bg-white px-5 text-[13px] font-medium text-neutral-900 transition hover:border-neutral-900"
                  >
                    {active.is_active ? 'Deactivate nominee' : 'Activate nominee'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setToDelete(active)}
                    aria-label={`Remove ${active.full_name}`}
                    className="h-12 w-full rounded-full border border-red-200 bg-white px-5 text-[13px] font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Remove nominee
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Add / Edit form */}
      {editing && (
        <form
          id="nominee-form"
          onSubmit={handleSave}
          className="mt-6 scroll-mt-24 border border-black/10 bg-black/[0.04] px-5 py-6 sm:px-7"
          aria-label={editing === 'new' ? 'Add nominee' : `Edit ${editing.full_name}`}
        >
          <h3 className="font-display text-2xl text-black">
            {editing === 'new' ? 'Add a nominee' : `Edit ${editing.full_name}`}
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
                className="mt-3 w-full rounded-full border border-black/10 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7B3F] hover:bg-gold/10"
              >
                {photoFile || (editing !== 'new' && editing.photograph_url) ? 'Replace photograph' : 'Upload photograph'}
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-black/45">JPG, PNG or WebP, under {MAX_MB} MB. Portrait crops display best.</p>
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
                <button type="button" onClick={() => setEditing(null)} disabled={saving} className="flex-1 rounded-full border border-black/15 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/80 hover:border-black/15">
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
