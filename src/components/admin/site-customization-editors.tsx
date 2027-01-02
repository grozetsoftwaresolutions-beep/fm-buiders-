'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, Plus, ArrowUp, ArrowDown, ChevronDown } from 'lucide-react';
import type { Company, Content } from '@/lib/content-schema';
import type { Catalog } from '@/lib/estimate';
import type { services } from '@/lib/brochure';
import { servicePhotos } from '@/components/services-showcase';
import { mediaSrc } from '@/lib/paths';
type Service = (typeof services)[number];
import { DEFAULT_ENQUIRY_TYPES } from '@/components/contact-whatsapp-wizard';

type PagePtr = { id: string; revision: number; published: boolean; data: Content };
type CompanyPtr = { id: string; revision: number };
type ServiceRow = { id: string; slug: string; revision: number; published: boolean; data: Content };
type JobRow = { id: string; slug: string; revision: number; published: boolean; archived: boolean; data: Content };

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function useStatus() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);

  async function post<T = Record<string, unknown>>(endpoint: string, payload: unknown, okMsg: string): Promise<T | null> {
    setBusy(true);
    setStatus('');
    setError(false);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) {
        setError(true);
        setStatus(json.error || 'Could not save changes.');
        return null;
      }
      setStatus(okMsg);
      router.refresh();
      return json;
    } catch {
      setError(true);
      setStatus('Network error while saving changes.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, status, error, setStatus, setError, post };
}

function StatusBanner({ status, error }: { status: string; error: boolean }) {
  if (!status) return null;
  return (
    <p className={`notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>
      {status}
    </p>
  );
}

export async function publishResidentialCatalog(
  post: <T = Record<string, unknown>>(endpoint: string, payload: unknown, okMsg: string) => Promise<T | null>,
  activeRate: { id: string; revision: number } | undefined,
  config: Catalog,
  okMsg: string,
) {
  if (activeRate) {
    await post('/api/admin/rates', { action: 'suspend', family: 'residential', id: activeRate.id, revision: activeRate.revision }, 'Replacing previous rate version...');
  }
  const effective = new Date(Date.now() - 60_000).toISOString();
  return post<{ id: string; revision: number }>(
    '/api/admin/rates',
    { action: 'publish', family: 'residential', config, effective, expires: null, approved: true },
    okMsg,
  );
}

/* ============================================================================
 * 1. SERVICES PAGE EDITOR
 * ========================================================================== */
export function ServicesPageEditor({
  pageEntry,
  baseServices,
  managedServices,
  canPublish,
}: {
  pageEntry?: PagePtr;
  baseServices: readonly Service[];
  managedServices: ServiceRow[];
  canPublish: boolean;
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();
  const [pagePtr, setPagePtr] = useState(pageEntry);
  const [pageTitle, setPageTitle] = useState(pageEntry?.data.title || 'Construction services');
  const [pageSummary, setPageSummary] = useState(
    pageEntry?.data.summary || 'Planning, engineering, construction and consulting for your project.',
  );

  const defaultCategories = [
    {
      key: 'Design & engineering',
      title: 'Design & engineering',
      eyebrow: 'Stage 01 · Plan Before You Build',
      intro: 'Start with plot-specific floor plans, 3D elevation direction, realistic cost budgets, permit guidance and structural engineering.',
    },
    {
      key: 'Construction',
      title: 'Construction',
      eyebrow: 'Stage 02 · Site Execution',
      intro: 'Choose full turnkey material-and-labour delivery or supervised skilled labour contracts with milestone quality reviews.',
    },
    {
      key: 'Specialised services',
      title: 'Specialised services',
      eyebrow: 'Stage 03 · Technical & Finishing',
      intro: 'Independent civil engineering advice, building upgrades, surface finishes and solar-ready sustainable design.',
    },
  ];
  const [deletedCatKeys, setDeletedCatKeys] = useState<string[]>(() =>
    (pageEntry?.data.blocks ?? [])
      .filter((b) => b.heading.startsWith('delcat::'))
      .map((b) => b.heading.slice('delcat::'.length)),
  );
  const [deletedServiceSlugs, setDeletedServiceSlugs] = useState<string[]>(() =>
    (pageEntry?.data.blocks ?? [])
      .filter((b) => b.heading.startsWith('delsvc::'))
      .map((b) => b.heading.slice('delsvc::'.length)),
  );
  const deletedCatSet = new Set(deletedCatKeys);
  const deletedSvcSet = new Set(deletedServiceSlugs);

  const initialCatBlocks = new Map(
    (pageEntry?.data.blocks ?? [])
      .filter((b) => b.heading.startsWith('cat::'))
      .map((b) => {
        const [, key, title, eyebrow] = b.heading.split('::');
        return [key, { title: title || key, eyebrow: eyebrow || '', intro: b.body }] as const;
      }),
  );
  const defaultKeys = new Set(defaultCategories.map((c) => c.key));
  const customCategories = Array.from(initialCatBlocks.entries())
    .filter(([key]) => !defaultKeys.has(key) && !deletedCatSet.has(key))
    .map(([key, ov]) => ({
      key,
      title: ov.title || key,
      eyebrow: ov.eyebrow || 'FM Builders Services',
      intro: ov.intro || '',
    }));
  const [categories, setCategories] = useState([
    ...defaultCategories
      .filter((c) => !deletedCatSet.has(c.key))
      .map((c) => {
        const ov = initialCatBlocks.get(c.key);
        return ov ? { ...c, title: ov.title || c.title, eyebrow: ov.eyebrow || c.eyebrow, intro: ov.intro || c.intro } : c;
      }),
    ...customCategories,
  ]);
  const [selectedCatKey, setSelectedCatKey] = useState('');
  const [showCategories, setShowCategories] = useState(true);
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatEyebrow, setNewCatEyebrow] = useState('');
  const [newCatIntro, setNewCatIntro] = useState('');

  const managedMap = new Map(managedServices.map((m) => [m.slug, m]));
  const baseSlugs = new Set<string>(baseServices.map((s) => s.slug));
  const combinedServices = [
    ...baseServices.map((s) => {
      const m = managedMap.get(s.slug);
      return {
        slug: s.slug,
        title: m?.data.title || s.title,
        summary: m?.data.summary || s.summary,
        group: (m?.data.type as string) || s.group,
        managed: m,
        isCustom: false,
      };
    }),
    ...managedServices
      .filter((m) => !baseSlugs.has(m.slug))
      .map((m) => ({
        slug: m.slug,
        title: m.data.title,
        summary: m.data.summary,
        group: (m?.data.type as string) || 'Construction',
        managed: m,
        isCustom: true,
      })),
  ].filter((s) => !deletedSvcSet.has(s.slug) && !deletedCatSet.has(s.group));

  // Add / edit service state
  const [showServices, setShowServices] = useState(true);
  const [creatingService, setCreatingService] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGroup, setNewGroup] = useState<string>('Construction');
  const [newSummary, setNewSummary] = useState('');
  const [newDeliverables, setNewDeliverables] = useState('');
  const [newImages, setNewImages] = useState<string[]>([]);
  const [uploadingNewPhoto, setUploadingNewPhoto] = useState(false);
  const [selectedServiceSlug, setSelectedServiceSlug] = useState<string>('');
  const activeService = combinedServices.find((s) => s.slug === selectedServiceSlug);
  const [editTitle, setEditTitle] = useState(activeService?.title ?? '');
  const [editSummary, setEditSummary] = useState(activeService?.summary ?? '');
  const [editGroup, setEditGroup] = useState<string>(activeService?.group ?? 'Construction');
  const [editImages, setEditImages] = useState<string[]>(activeService?.managed?.data.images ?? []);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  function buildCategoryBlocks(
    cats = categories,
    delCats = deletedCatKeys,
    delSvcs = deletedServiceSlugs,
  ) {
    const otherBlocks = (pagePtr?.data.blocks ?? []).filter(
      (b) => !b.heading.startsWith('cat::') && !b.heading.startsWith('delcat::') && !b.heading.startsWith('delsvc::'),
    );
    const catBlocks = cats.map((c) => ({
      heading: `cat::${c.key}::${c.title.trim() || c.key}::${c.eyebrow.trim()}`,
      body: c.intro.trim(),
    }));
    const delCatBlocks = delCats.map((k) => ({ heading: `delcat::${k}`, body: '' }));
    const delSvcBlocks = delSvcs.map((s) => ({ heading: `delsvc::${s}`, body: '' }));
    return [...otherBlocks, ...catBlocks, ...delCatBlocks, ...delSvcBlocks];
  }

  function deleteCategory(key: string, title: string) {
    if (!window.confirm(`Delete main category "${title}"?`)) return;
    const nextCats = categories.filter((c) => c.key !== key);
    const nextDeletedCats = deletedCatKeys.includes(key) ? deletedCatKeys : [...deletedCatKeys, key];
    setCategories(nextCats);
    setDeletedCatKeys(nextDeletedCats);
    setSelectedCatKey(nextCats[0]?.key ?? '');
    setError(false);
    setStatus(`Category "${title}" removed. Click Save & Publish Categories to apply.`);
  }

  async function deleteServiceItem(s: (typeof combinedServices)[number]) {
    if (!window.confirm(`Delete service "${s.title}"?`)) return;
    if (s.isCustom && s.managed) {
      await post(
        '/api/admin/content',
        {
          kind: 'service',
          slug: s.managed.slug,
          action: 'archive',
          id: s.managed.id,
          revision: s.managed.revision,
          data: s.managed.data,
        },
        `Service "${s.title}" deleted.`,
      );
      return;
    }
    const nextDeletedSvcs = deletedServiceSlugs.includes(s.slug) ? deletedServiceSlugs : [...deletedServiceSlugs, s.slug];
    setDeletedServiceSlugs(nextDeletedSvcs);
    const blocks = buildCategoryBlocks(categories, deletedCatKeys, nextDeletedSvcs);
    const res = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'page',
        slug: 'services',
        action: canPublish ? 'publish' : 'save',
        ...(pagePtr ? { id: pagePtr.id, revision: pagePtr.revision } : {}),
        data: {
          ...(pagePtr?.data ?? {}),
          title: pageTitle.trim() || 'Construction services',
          summary: pageSummary.trim(),
          blocks,
          approved: true,
        },
      },
      `Service "${s.title}" deleted.`,
    );
    if (res?.id) setPagePtr({ id: res.id, revision: res.revision, published: canPublish, data: { ...(pagePtr?.data ?? ({} as Content)), title: pageTitle, summary: pageSummary, blocks } });
  }

  async function addNewService(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const slug = toSlug(newTitle) || `service-${Date.now().toString(36)}`;
    const blocks = newDeliverables
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((heading) => ({ heading, body: '' }));
    const res = await post(
      '/api/admin/content',
      {
        kind: 'service',
        slug,
        action: canPublish ? 'publish' : 'save',
        data: {
          title: newTitle.trim(),
          summary: newSummary.trim() || `${newGroup} service by FM Builders.`,
          type: newGroup,
          images: newImages,
          blocks,
          approved: true,
        },
      },
      canPublish ? 'New service added and published.' : 'New service saved as draft.',
    );
    if (res) {
      setNewTitle('');
      setNewSummary('');
      setNewDeliverables('');
      setNewImages([]);
      setCreatingService(false);
    }
  }

  async function saveServiceEdit(slug: string, managed?: ServiceRow) {
    await post(
      '/api/admin/content',
      {
        kind: 'service',
        slug,
        action: canPublish ? 'publish' : 'save',
        ...(managed ? { id: managed.id, revision: managed.revision } : {}),
        data: {
          ...(managed?.data ?? {}),
          title: editTitle.trim(),
          summary: editSummary.trim(),
          type: editGroup,
          images: editImages,
          approved: true,
        },
      },
      'Service updated.',
    );
  }

  async function uploadServicePhoto(
    file: File | undefined,
    title: string,
    onDone: (id: string) => void,
    setLoading: (v: boolean) => void,
    doneMsg: string,
  ) {
    if (!file) return;
    setLoading(true);
    setError(false);
    setStatus('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('alt', title || 'FM Builders service');
      form.append('caption', title || 'FM Builders service');
      form.append('rights', 'FM Builders service photo');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const json = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !json.id) {
        setError(true);
        setStatus(json.error || 'Could not upload photo.');
        return;
      }
      onDone(json.id);
      setStatus(doneMsg);
    } catch {
      setError(true);
      setStatus('Network error while uploading photo.');
    } finally {
      setLoading(false);
    }
  }

  async function handleServicePhotoUpload(file: File | undefined) {
    if (!activeService) return;
    await uploadServicePhoto(
      file,
      editTitle.trim() || activeService.title,
      (id) => setEditImages((prev) => [id, ...prev.slice(1)]),
      setUploadingPhoto,
      'Photo uploaded. Click Save & Publish Service to apply.',
    );
  }

  const selectedCatIdx = categories.findIndex((c) => c.key === selectedCatKey);
  const activeCat = selectedCatIdx >= 0 ? categories[selectedCatIdx] : undefined;

  async function saveHeaderAndCategories(e: FormEvent) {
    e.preventDefault();
    const blocks = buildCategoryBlocks();
    const res = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'page',
        slug: 'services',
        action: canPublish ? 'publish' : 'save',
        ...(pagePtr ? { id: pagePtr.id, revision: pagePtr.revision } : {}),
        data: {
          ...(pagePtr?.data ?? {}),
          title: pageTitle.trim() || 'Construction services',
          summary: pageSummary.trim(),
          blocks,
          approved: true,
        },
      },
      'Services header and main categories updated.',
    );
    if (res?.id) setPagePtr({ id: res.id, revision: res.revision, published: canPublish, data: { ...(pagePtr?.data ?? ({} as Content)), title: pageTitle, summary: pageSummary, blocks } });
  }

  function createNewCategory() {
    const title = newCatTitle.trim();
    if (!title) return;
    const key = title;
    const nextCats = categories.some((c) => c.key === key)
      ? categories
      : [
          ...categories,
          {
            key,
            title,
            eyebrow: newCatEyebrow.trim() || `Stage 0${categories.length + 1} · Services`,
            intro: newCatIntro.trim(),
          },
        ];
    setCategories(nextCats);
    setSelectedCatKey(key);
    setCreatingCat(false);
    setNewCatTitle('');
    setNewCatEyebrow('');
    setNewCatIntro('');
    setError(false);
    setStatus(`Category "${title}" added. Click Save & Publish Categories to apply.`);
  }

  return (
    <div className="form-stack">
      <StatusBanner status={status} error={error} />

      <form className="panel form-stack" onSubmit={saveHeaderAndCategories}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0 }}>1. Main Categories ({categories.length})</h2>
          <button
            type="button"
            className="text-button"
            aria-expanded={showCategories}
            aria-label={showCategories ? 'Hide Main Categories' : 'Show Main Categories'}
            onClick={() => setShowCategories((prev) => !prev)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span>{showCategories ? 'Hide' : 'Edit'}</span>
            <ChevronDown
              size={18}
              style={{
                transform: showCategories ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          </button>
        </div>

        {showCategories && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
          <label style={{ flex: '1 1 260px' }}>
            Select Main Category to Edit ({categories.length})
            <select
              value={activeCat?.key ?? ''}
              onChange={(e) => {
                setSelectedCatKey(e.target.value);
                setCreatingCat(false);
              }}
            >
              <option value="">Select a main category...</option>
              {categories.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button button-outline"
            onClick={() => setCreatingCat((prev) => !prev)}
          >
            <Plus size={16} /> {creatingCat ? 'Cancel New Category' : 'Create New Category'}
          </button>
        </div>

        {creatingCat ? (
          <div className="panel form-stack">
            <h3>New Main Category</h3>
            <div className="form-grid">
              <label>
                Category Title
                <input
                  value={newCatTitle}
                  onChange={(e) => setNewCatTitle(e.target.value)}
                  placeholder="e.g. Interior & Modular"
                  required
                />
              </label>
              <label>
                Stage / Eyebrow Label
                <input
                  value={newCatEyebrow}
                  onChange={(e) => setNewCatEyebrow(e.target.value)}
                  placeholder={`Stage 0${categories.length + 1} · Custom Services`}
                />
              </label>
            </div>
            <label>
              Category Intro Description
              <textarea
                rows={2}
                value={newCatIntro}
                onChange={(e) => setNewCatIntro(e.target.value)}
                placeholder="Short description shown under the category heading..."
              />
            </label>
            <div className="actions">
              <button type="button" className="button" onClick={createNewCategory} disabled={busy || !newCatTitle.trim()}>
                <Plus size={16} /> Add Category
              </button>
            </div>
          </div>
        ) : (
          activeCat && (
            <div className="form-stack">
              <div className="form-grid">
                <label>
                  Category Title
                  <input
                    value={activeCat.title}
                    onChange={(e) =>
                      setCategories((prev) => prev.map((c, i) => (i === selectedCatIdx ? { ...c, title: e.target.value } : c)))
                    }
                    required
                  />
                </label>
                <label>
                  Stage / Eyebrow Label
                  <input
                    value={activeCat.eyebrow}
                    onChange={(e) =>
                      setCategories((prev) => prev.map((c, i) => (i === selectedCatIdx ? { ...c, eyebrow: e.target.value } : c)))
                    }
                  />
                </label>
              </div>
              <label>
                Category Intro Description
                <textarea
                  rows={2}
                  value={activeCat.intro}
                  onChange={(e) =>
                    setCategories((prev) => prev.map((c, i) => (i === selectedCatIdx ? { ...c, intro: e.target.value } : c)))
                  }
                />
              </label>
            </div>
          )
        )}

        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            Save &amp; Publish Categories
          </button>
          {!creatingCat && activeCat && (
            <button
              type="button"
              className="button button-outline"
              disabled={busy}
              onClick={() => deleteCategory(activeCat.key, activeCat.title)}
            >
              <Trash2 size={14} /> Delete Category
            </button>
          )}
          <Link className="button button-outline" href="/services" target="_blank">
            View Services Page
          </Link>
        </div>
          </>
        )}
      </form>

      <div className="panel form-stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0 }}>2. Services ({combinedServices.length})</h2>
          <button
            type="button"
            className="text-button"
            aria-expanded={showServices}
            aria-label={showServices ? 'Hide Services' : 'Show Services'}
            onClick={() => setShowServices((prev) => !prev)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span>{showServices ? 'Hide' : 'Edit'}</span>
            <ChevronDown
              size={18}
              style={{
                transform: showServices ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          </button>
        </div>

        {showServices && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
              <label style={{ flex: '1 1 260px' }}>
                Select Service to Edit ({combinedServices.length})
                <select
                  value={activeService?.slug ?? ''}
                  onChange={(e) => {
                    const next = combinedServices.find((s) => s.slug === e.target.value);
                    setSelectedServiceSlug(e.target.value);
                    setCreatingService(false);
                    if (next) {
                      setEditTitle(next.title);
                      setEditSummary(next.summary);
                      setEditGroup(next.group);
                      setEditImages(next.managed?.data.images ?? []);
                    }
                  }}
                >
                  <option value="">Select a service...</option>
                  {combinedServices.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title} ({s.group})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button button-outline"
            onClick={() => setCreatingService((prev) => !prev)}
          >
            <Plus size={16} /> {creatingService ? 'Cancel New Service' : 'Add New Service'}
          </button>
        </div>

        {creatingService ? (
          <form className="panel form-stack" onSubmit={addNewService}>
            <h3>New Service</h3>
            <div className="form-grid">
              <label>
                Service name
                <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Interior Fit-out" required minLength={2} maxLength={160} />
              </label>
              <label>
                Category
                <select value={newGroup} onChange={(e) => setNewGroup(e.target.value)}>
                  <option value="">Select a main category...</option>
              {categories.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Short summary
              <textarea rows={2} value={newSummary} onChange={(e) => setNewSummary(e.target.value)} placeholder="Brief description shown on the service card..." maxLength={2400} />
            </label>
            <label>
              Key deliverables (one per line, optional)
              <textarea rows={3} value={newDeliverables} onChange={(e) => setNewDeliverables(e.target.value)} placeholder="Site measurement&#10;3D concept layout&#10;Material specification" />
            </label>
            <div className="form-stack" style={{ gap: '8px' }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Service Photo (optional)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                {newImages[0] && (
                  <img
                    src={mediaSrc(newImages[0], 480)}
                    alt={newTitle || 'New service photo'}
                    style={{ width: '96px', height: '68px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                )}
                <label className="button button-outline" style={{ cursor: 'pointer', margin: 0 }}>
                  {uploadingNewPhoto ? 'Uploading…' : newImages[0] ? 'Change Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    style={{ display: 'none' }}
                    disabled={uploadingNewPhoto || busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      void uploadServicePhoto(
                        file,
                        newTitle.trim() || 'New service',
                        (id) => setNewImages([id]),
                        setUploadingNewPhoto,
                        'Photo uploaded. Click Add Service to publish.',
                      );
                    }}
                  />
                </label>
                {newImages[0] && (
                  <button
                    type="button"
                    className="text-button"
                    disabled={uploadingNewPhoto || busy}
                    onClick={() => {
                      if (!window.confirm('Remove this uploaded photo?')) return;
                      setNewImages([]);
                    }}
                  >
                    <Trash2 size={14} /> Delete Photo
                  </button>
                )}
              </div>
            </div>
            <div className="actions">
              <button className="button" type="submit" disabled={busy || uploadingNewPhoto}>
                <Plus size={16} /> Add Service
              </button>
            </div>
          </form>
        ) : (
          activeService && (
            <div className="form-stack">
              <p className="muted" style={{ margin: 0 }}>
                Status: {activeService.managed ? (activeService.managed.published ? 'Customized & Published' : 'Draft') : 'Default'}
              </p>
              <div className="form-grid">
                <label>
                  Service title
                  <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                </label>
                <label>
                  Category
                  <select value={editGroup} onChange={(e) => setEditGroup(e.target.value)}>
                    <option value="">Select a main category...</option>
              {categories.map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="form-grid" style={{ alignItems: 'start' }}>
                <label>
                  Summary
                  <textarea rows={3} value={editSummary} onChange={(e) => setEditSummary(e.target.value)} />
                </label>
                <div className="form-stack" style={{ gap: '8px' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Service Photo</span>
                  {(() => {
                    const customImg = editImages[0] ? mediaSrc(editImages[0], 480) : null;
                    const fallbackImg = servicePhotos[activeService.slug]?.src ?? null;
                    const previewSrc = customImg || fallbackImg;
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        {previewSrc ? (
                          <img
                            src={previewSrc}
                            alt={editTitle || activeService.title}
                            style={{ width: '96px', height: '68px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                          />
                        ) : (
                          <span className="muted" style={{ fontSize: '0.86rem' }}>No photo set</span>
                        )}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <label className="button button-outline" style={{ cursor: 'pointer', margin: 0 }}>
                            {uploadingPhoto ? 'Uploading…' : previewSrc ? 'Change Photo' : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              style={{ display: 'none' }}
                              disabled={uploadingPhoto || busy}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                void handleServicePhotoUpload(file);
                              }}
                            />
                          </label>
                          {editImages.length > 0 && (
                            <button
                              type="button"
                              className="text-button"
                              disabled={uploadingPhoto || busy}
                              onClick={() => {
                                if (!window.confirm('Delete this custom service photo?')) return;
                                setEditImages([]);
                                setError(false);
                                setStatus('Photo removed. Click Save & Publish Service to apply.');
                              }}
                            >
                              <Trash2 size={14} /> Delete Photo
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="actions">
                <button type="button" className="button" onClick={() => saveServiceEdit(activeService.slug, activeService.managed)} disabled={busy}>
                  Save &amp; Publish Service
                </button>
                {activeService.managed && (
                  <Link className="button button-outline" href={`/admin/content/service/${activeService.managed.id}`}>
                    Photos &amp; Details
                  </Link>
                )}
                <button type="button" className="button button-outline" onClick={() => void deleteServiceItem(activeService)} disabled={busy}>
                  <Trash2 size={14} /> Delete Service
                </button>
              </div>
            </div>
          )
        )}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. PRICING PAGE EDITOR
 * ========================================================================== */
export function PricingPageEditor({
  initialCatalog,
  activeRatePtr,
}: {
  initialCatalog: Catalog;
  activeRatePtr?: { id: string; revision: number };
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();

  const [ratePtr, setRatePtr] = useState(activeRatePtr);
  const [tiers, setTiers] = useState(initialCatalog.tiers);
  const [showPackages, setShowPackages] = useState(true);
  const [selectedTierId, setSelectedTierId] = useState('');
  const [specs, setSpecs] = useState(initialCatalog.specs);

  // Add new material spec row
  const [showSpecs, setShowSpecs] = useState(true);
  const [selectedSpecId, setSelectedSpecId] = useState('');
  const [showAddSpec, setShowAddSpec] = useState(false);
  const [newSpecGroup, setNewSpecGroup] = useState('Structure & Masonry');
  const [customSpecGroup, setCustomSpecGroup] = useState('');
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecTierValues, setNewSpecTierValues] = useState<Record<string, string>>({});

  const baseCategories = ['Structure & Masonry', 'Electrical & Plumbing', 'Flooring, Doors & Painting'];
  const specCategories = Array.from(new Set([...baseCategories, ...specs.map((s) => s.group).filter(Boolean)]));

  function updateTier(idx: number, patch: Partial<(typeof tiers)[number]>) {
    setTiers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function updateTierSpec(tierIdx: number, specId: string, val: string) {
    setTiers((prev) =>
      prev.map((t, i) => (i === tierIdx ? { ...t, specs: { ...t.specs, [specId]: val } } : t)),
    );
  }

  function addSpecRow() {
    const itemName = newSpecName.trim();
    const categoryName = (newSpecGroup === '__other__' ? customSpecGroup : newSpecGroup).trim();
    if (!itemName || !categoryName) return;
    const baseId = toSlug(itemName) || `spec-${Date.now().toString(36)}`;
    const id = specs.some((s) => s.id === baseId) ? `${baseId}-${Date.now().toString(36)}` : baseId;
    setSpecs((prev) => [...prev, { id, group: categoryName, name: itemName }]);
    setTiers((prev) =>
      prev.map((t) => ({
        ...t,
        specs: { ...t.specs, [id]: (newSpecTierValues[t.id] ?? '').trim() },
      })),
    );
    setSelectedSpecId(id);
    setShowSpecs(true);
    setNewSpecName('');
    setCustomSpecGroup('');
    setNewSpecTierValues({});
    setShowAddSpec(false);
  }

  function removeSpecRow(specId: string) {
    const specName = specs.find((s) => s.id === specId)?.name ?? specId;
    if (!window.confirm(`Delete material row "${specName}"?`)) return;
    setSpecs((prev) => prev.filter((s) => s.id !== specId));
    if (selectedSpecId === specId) setSelectedSpecId('');
    setTiers((prev) =>
      prev.map((t) => {
        const nextSpecs = { ...t.specs };
        delete nextSpecs[specId];
        return { ...t, specs: nextSpecs };
      }),
    );
  }

  function removeTier(tierId: string) {
    if (tiers.length <= 1) {
      setError(true);
      setStatus('At least one package is required.');
      return;
    }
    const target = tiers.find((t) => t.id === tierId);
    if (!target) return;
    if (!window.confirm(`Delete package "${target.name}"? Click Save & Publish Pricing & Specs to apply.`)) return;
    setTiers((prev) => prev.filter((t) => t.id !== tierId));
    setSelectedTierId('');
    setError(false);
    setStatus(`Package "${target.name}" removed. Click Save & Publish Pricing & Specs to apply.`);
  }

  async function savePricingCatalog() {
    const tierIds = new Set(tiers.map((t) => t.id));
    const nextConfig: Catalog = {
      ...initialCatalog,
      tiers,
      specs,
      extras: initialCatalog.extras.map((e) => ({
        ...e,
        included: e.included.filter((id) => tierIds.has(id)),
        overrides: Object.fromEntries(Object.entries(e.overrides).filter(([k]) => tierIds.has(k))),
      })),
    };
    const res = await publishResidentialCatalog(
      post,
      ratePtr,
      nextConfig,
      'Pricing packages & material comparison published to website.',
    );
    if (res?.id) setRatePtr({ id: res.id, revision: res.revision });
  }

  const selectedTierIdx = tiers.findIndex((t) => t.id === selectedTierId);
  const activeTier = selectedTierIdx >= 0 ? tiers[selectedTierIdx] : undefined;
  const activeSpec = specs.find((s) => s.id === selectedSpecId);

  return (
    <div className="form-stack">
      <StatusBanner status={status} error={error} />

      <div className="panel form-stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0 }}>1. Construction Packages (Standard / Premium)</h2>
          <button
            type="button"
            className="text-button"
            aria-expanded={showPackages}
            aria-label={showPackages ? 'Hide Construction Packages' : 'Show Construction Packages'}
            onClick={() => setShowPackages((prev) => !prev)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span>{showPackages ? 'Hide' : 'Edit'}</span>
            <ChevronDown
              size={18}
              style={{
                transform: showPackages ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          </button>
        </div>
        {showPackages && (
          <>
            <label>
              Select Package to Edit
              <select value={activeTier?.id ?? ''} onChange={(e) => setSelectedTierId(e.target.value)}>
                <option value="">Select a package...</option>
                {tiers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} Package
              </option>
            ))}
          </select>
        </label>
        {activeTier && (
          <div className="panel form-stack">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0 }}>{activeTier.name} Package</h3>
              <button type="button" className="text-button" onClick={() => removeTier(activeTier.id)}>
                <Trash2 size={14} /> Delete Package
              </button>
            </div>
            <div className="form-grid">
              <label>
                Package Name
                <input value={activeTier.name} onChange={(e) => updateTier(selectedTierIdx, { name: e.target.value })} />
              </label>
              <label>
                Ground Floor Rate (₹ / sq.ft)
                <input
                  type="number"
                  min={0}
                  value={activeTier.ratePaise !== null ? Math.round(activeTier.ratePaise / 100) : 0}
                  onChange={(e) => updateTier(selectedTierIdx, { ratePaise: Math.max(0, Math.round(e.target.valueAsNumber || 0)) * 100 })}
                />
              </label>
              <label>
                Upper Floor Rate (₹ / sq.ft, optional)
                <input
                  type="number"
                  min={0}
                  value={activeTier.upperFloorRatePaise != null ? Math.round(activeTier.upperFloorRatePaise / 100) : ''}
                  placeholder="Same as ground floor"
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    updateTier(selectedTierIdx, { upperFloorRatePaise: val ? Math.max(0, Math.round(Number(val) || 0)) * 100 : null });
                  }}
                />
              </label>
            </div>
            <label>
              Package Description
              <textarea rows={2} value={activeTier.description} onChange={(e) => updateTier(selectedTierIdx, { description: e.target.value })} />
            </label>
          </div>
        )}
          </>
        )}
      </div>

      <div className="panel form-stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>2. Material &amp; Brand Comparison Table ({specs.length})</h2>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="text-button"
              aria-expanded={showSpecs}
              aria-label={showSpecs ? 'Hide Materials' : 'Show Materials'}
              onClick={() => setShowSpecs((prev) => !prev)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{showSpecs ? 'Hide' : 'Edit'}</span>
              <ChevronDown
                size={18}
                style={{
                  transform: showSpecs ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => setShowAddSpec((prev) => !prev)}
            >
              <Plus size={16} /> Add New
            </button>
          </div>
        </div>
        <p className="muted">Edit brands and specifications shown when clients click Compare or View Material Spec.</p>
        {showSpecs && (
          <>
            <label>
              Select Material to Edit
              <select value={activeSpec?.id ?? ''} onChange={(e) => setSelectedSpecId(e.target.value)}>
                <option value="">Select a material...</option>
                {specs.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.name} ({spec.group})
                  </option>
                ))}
              </select>
            </label>
            {activeSpec && (
              <div className="record" key={activeSpec.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <strong>
                    {activeSpec.name} <span className="muted">({activeSpec.group})</span>
                  </strong>
                  <button type="button" className="text-button" onClick={() => removeSpecRow(activeSpec.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
                <div className="form-grid" style={{ marginTop: '8px' }}>
                  {tiers.map((t, tierIdx) => (
                    <label key={t.id}>
                      {t.name} Brand / Spec
                      <input
                        value={t.specs[activeSpec.id] ?? ''}
                        onChange={(e) => updateTierSpec(tierIdx, activeSpec.id, e.target.value)}
                        placeholder={`Enter ${t.name} spec`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {showAddSpec && (
          <div className="panel form-stack" style={{ marginTop: '12px' }}>
            <h3>Add New Material</h3>
            <div className="form-grid">
              <label>
                New Material Category
                <select value={newSpecGroup} onChange={(e) => setNewSpecGroup(e.target.value)}>
                  {specCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__other__">Other Material Category</option>
                </select>
              </label>
              {newSpecGroup === '__other__' && (
                <label>
                  Custom Material Category
                  <input
                    value={customSpecGroup}
                    onChange={(e) => setCustomSpecGroup(e.target.value)}
                    placeholder="Enter custom category name"
                  />
                </label>
              )}
              <label>
                New Material Item Name
                <input value={newSpecName} onChange={(e) => setNewSpecName(e.target.value)} placeholder="e.g. Bathroom Tiles" />
              </label>
              {tiers.map((t) => (
                <label key={t.id}>
                  {t.name} Brand / Spec
                  <input
                    value={newSpecTierValues[t.id] ?? ''}
                    onChange={(e) =>
                      setNewSpecTierValues((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder={`Enter ${t.name} spec`}
                  />
                </label>
              ))}
            </div>
            <div className="actions">
              <button
                type="button"
                className="button"
                onClick={addSpecRow}
                disabled={!newSpecName.trim() || (newSpecGroup === '__other__' && !customSpecGroup.trim())}
              >
                <Plus size={16} /> Add Material
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setShowAddSpec(false);
                  setNewSpecName('');
                  setCustomSpecGroup('');
                  setNewSpecTierValues({});
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        <div className="actions">
          <button type="button" className="button" onClick={savePricingCatalog} disabled={busy}>
            Save &amp; Publish Pricing &amp; Specs
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. CAREERS PAGE EDITOR
 * ========================================================================== */
export function CareersPageEditor({
  pageEntry,
  jobs,
  canPublish,
}: {
  pageEntry?: PagePtr;
  jobs: JobRow[];
  canPublish: boolean;
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();
  const [pagePtr, setPagePtr] = useState(pageEntry);
  const [pageTitle, setPageTitle] = useState(pageEntry?.data.title || 'Careers');
  const [pageSummary, setPageSummary] = useState(pageEntry?.data.summary || 'Explore open roles at FM Builders.');
  const [showCareersHeader, setShowCareersHeader] = useState(false);

  const [roleTitle, setRoleTitle] = useState('');
  const [location, setLocation] = useState('Kumbakonam, Tamil Nadu');
  const [jobType, setJobType] = useState('Full-time');
  const [roleSummary, setRoleSummary] = useState('');
  const [responsibilities, setResponsibilities] = useState('');

  async function savePageHeader(e: FormEvent) {
    e.preventDefault();
    const res = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'page',
        slug: 'careers',
        action: canPublish ? 'publish' : 'save',
        ...(pagePtr ? { id: pagePtr.id, revision: pagePtr.revision } : {}),
        data: {
          ...(pagePtr?.data ?? {}),
          title: pageTitle.trim() || 'Careers',
          summary: pageSummary.trim(),
          approved: true,
        },
      },
      'Careers page header updated.',
    );
    if (res?.id) setPagePtr({ id: res.id, revision: res.revision, published: canPublish, data: { ...(pagePtr?.data ?? ({} as Content)), title: pageTitle, summary: pageSummary } });
  }

  async function addJob(e: FormEvent) {
    e.preventDefault();
    if (!roleTitle.trim()) return;
    const slug = toSlug(`${roleTitle}-${Date.now().toString(36)}`) || `job-${Date.now()}`;
    const res = await post(
      '/api/admin/content',
      {
        kind: 'job',
        slug,
        action: canPublish ? 'publish' : 'save',
        data: {
          title: roleTitle.trim(),
          locality: location.trim(),
          type: jobType.trim(),
          summary: roleSummary.trim(),
          blocks: responsibilities.trim()
            ? [{ heading: 'Responsibilities & Requirements', body: responsibilities.trim() }]
            : [],
          approved: true,
        },
      },
      canPublish ? 'Job vacancy published to Careers page.' : 'Job vacancy saved as draft.',
    );
    if (res) {
      setRoleTitle('');
      setRoleSummary('');
      setResponsibilities('');
    }
  }

  async function toggleJobPublish(job: JobRow) {
    const action = job.published ? 'unpublish' : 'publish';
    await post(
      '/api/admin/content',
      { kind: 'job', slug: job.slug, action, id: job.id, revision: job.revision, data: { ...job.data, approved: true } },
      job.published ? 'Vacancy unpublished.' : 'Vacancy published.',
    );
  }

  async function archiveJob(job: JobRow) {
    if (!window.confirm(`Archive vacancy "${job.data.title}"?`)) return;
    await post(
      '/api/admin/content',
      { kind: 'job', slug: job.slug, action: 'archive', id: job.id, revision: job.revision, data: job.data },
      'Vacancy archived.',
    );
  }

  return (
    <div className="form-stack">
      <StatusBanner status={status} error={error} />

      <form className="panel form-stack" onSubmit={savePageHeader}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0 }}>1. Careers Page Header</h2>
          <button
            type="button"
            className="text-button"
            aria-expanded={showCareersHeader}
            aria-label={showCareersHeader ? 'Hide Careers Page Header' : 'Show Careers Page Header'}
            onClick={() => setShowCareersHeader((prev) => !prev)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span>{showCareersHeader ? 'Hide' : 'Edit'}</span>
            <ChevronDown
              size={18}
              style={{
                transform: showCareersHeader ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          </button>
        </div>
        {showCareersHeader && (
          <>
            <label>
              Page title
              <input value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} required minLength={2} maxLength={160} />
            </label>
            <label>
              Intro summary
              <textarea rows={2} value={pageSummary} onChange={(e) => setPageSummary(e.target.value)} maxLength={2400} />
            </label>
            <div className="actions">
              <button className="button" type="submit" disabled={busy}>
                Save &amp; Publish Header
              </button>
              <Link className="button button-outline" href="/careers" target="_blank">
                View Careers Page
              </Link>
              <Link className="button button-outline" href="/admin/applications">
                View Applications
              </Link>
            </div>
          </>
        )}
      </form>

      <form className="panel form-stack" onSubmit={addJob}>
        <h2>2. Post New Job Vacancy</h2>
        <div className="form-grid">
          <label>
            Role title
            <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. Site Civil Engineer" required minLength={2} maxLength={160} />
          </label>
          <label>
            Location
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kumbakonam, Tamil Nadu" />
          </label>
          <label>
            Employment type
            <select value={jobType} onChange={(e) => setJobType(e.target.value)}>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </label>
        </div>
        <label>
          Role summary
          <textarea rows={2} value={roleSummary} onChange={(e) => setRoleSummary(e.target.value)} placeholder="Brief overview of the role and experience required..." />
        </label>
        <label>
          Responsibilities &amp; requirements
          <textarea rows={3} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} placeholder="Site supervision, BBS checking, quality control..." />
        </label>
        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            <Plus size={16} /> {canPublish ? 'Publish Vacancy' : 'Save Draft'}
          </button>
        </div>
      </form>

      <div className="panel form-stack">
        <h2>3. Open &amp; Draft Vacancies ({jobs.length})</h2>
        {jobs.length === 0 ? (
          <p className="muted">No job vacancies added yet.</p>
        ) : (
          <div className="record-list">
            {jobs.map((job) => (
              <article className="record" key={job.id}>
                <div>
                  <h3>{job.data.title}</h3>
                  <p className="muted">
                    {job.published ? 'Published' : 'Draft'} · {job.data.locality || 'Kumbakonam'} · {job.data.type || 'Full-time'}
                  </p>
                </div>
                <div className="actions">
                  {canPublish && (
                    <button type="button" className="button button-outline button-small" onClick={() => toggleJobPublish(job)} disabled={busy}>
                      {job.published ? 'Unpublish' : 'Publish'}
                    </button>
                  )}
                  <Link className="button button-outline button-small" href={`/admin/content/job/${job.id}`}>
                    Edit
                  </Link>
                  <button type="button" className="text-button" onClick={() => archiveJob(job)} disabled={busy}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. CONTACT PAGE EDITOR
 * ========================================================================== */
export function ContactPageEditor({
  companyData,
  companyEntry,
}: {
  companyData: Company;
  companyEntry?: CompanyPtr;
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();
  const [compPtr, setCompPtr] = useState(companyEntry);

  const [phone, setPhone] = useState(companyData.phone || '+919566305001');
  const [whatsapp, setWhatsapp] = useState(companyData.whatsapp || '+919566305001');
  const [email, setEmail] = useState(companyData.email || 'fmbuilderskumbakonam@gmail.com');
  const [address, setAddress] = useState(companyData.address || '');
  const [locality, setLocality] = useState(companyData.locality || 'Kumbakonam, Tamil Nadu');
  const [region, setRegion] = useState(companyData.region || 'Delta District');
  const [hours, setHours] = useState(companyData.hours || '');
  const [map, setMap] = useState(companyData.map || '');
  const [quoteLabel, setQuoteLabel] = useState(companyData.quoteLabel || 'Request a consultation');
  const [instagram, setInstagram] = useState(companyData.instagram || '');
  const [facebook, setFacebook] = useState(companyData.facebook || '');
  const [youtube, setYoutube] = useState(companyData.youtube || '');
  const [consultationTypes, setConsultationTypes] = useState<string[]>(
    companyData.consultationTypes.length ? companyData.consultationTypes : [...DEFAULT_ENQUIRY_TYPES],
  );
  const [selectedOptIdx, setSelectedOptIdx] = useState(0);
  const [newOption, setNewOption] = useState('');
  const safeOptIdx = Math.min(selectedOptIdx, Math.max(0, consultationTypes.length - 1));

  async function saveAllContact(e: FormEvent) {
    e.preventDefault();
    const cRes = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'company',
        slug: 'company',
        action: 'publish',
        ...(compPtr ? { id: compPtr.id, revision: compPtr.revision } : {}),
        data: {
          ...companyData,
          phone,
          whatsapp,
          email,
          address,
          locality,
          region,
          hours,
          map,
          quoteLabel,
          instagram,
          facebook,
          youtube,
          consultationTypes: consultationTypes.map((s) => s.trim()).filter(Boolean),
          approved: true,
        },
      },
      'Contact page details & consultation options published.',
    );
    if (cRes?.id) setCompPtr({ id: cRes.id, revision: cRes.revision });
  }

  function moveOption(idx: number, dir: -1 | 1) {
    const next = [...consultationTypes];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setConsultationTypes(next);
  }

  return (
    <form className="form-stack" onSubmit={saveAllContact}>
      <StatusBanner status={status} error={error} />

      <div className="panel form-stack">
        <h2>1. Office, Direct Contact &amp; Social Links</h2>
        <div className="form-grid">
          <label>
            Direct Phone (Call button)
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 95663 05001" />
          </label>
          <label>
            WhatsApp Number
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+91 95663 05001" />
          </label>
          <label>
            Direct Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="fmbuilderskumbakonam@gmail.com" />
          </label>
          <label>
            Consultation Form Heading
            <input value={quoteLabel} onChange={(e) => setQuoteLabel(e.target.value)} maxLength={40} />
          </label>
          <label>
            Locality
            <input value={locality} onChange={(e) => setLocality(e.target.value)} />
          </label>
          <label>
            Serving Region
            <input value={region} onChange={(e) => setRegion(e.target.value)} />
          </label>
          <label>
            Working Hours
            <input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Mon – Sat, 9:30 AM – 6:30 PM" />
          </label>
          <label>
            Google Map HTTPS Link
            <input type="url" value={map} onChange={(e) => setMap(e.target.value)} placeholder="https://maps.google.com/..." />
          </label>
        </div>
        <label>
          Office Address
          <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <div className="form-grid">
          <label>
            Instagram URL
            <input type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
          </label>
          <label>
            Facebook URL
            <input type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} />
          </label>
          <label>
            YouTube URL
            <input type="url" value={youtube} onChange={(e) => setYoutube(e.target.value)} />
          </label>
        </div>
      </div>

      <div className="panel form-stack">
        <h2>2. Consultation Enquiry Dropdown Options ({consultationTypes.length})</h2>
        <p className="muted">Select an option from the dropdown to edit, reorder, or delete it, or add a new option below.</p>
        {consultationTypes.length > 0 && (
          <>
            <label>
              Select Option to Edit
              <select value={safeOptIdx} onChange={(e) => setSelectedOptIdx(Number(e.target.value))}>
                {consultationTypes.map((opt, idx) => (
                  <option key={`${opt}-${idx}`} value={idx}>
                    {idx + 1}. {opt || '(Empty)'}
                  </option>
                ))}
              </select>
            </label>
            <div className="record">
              <input
                value={consultationTypes[safeOptIdx] ?? ''}
                onChange={(e) =>
                  setConsultationTypes((prev) => prev.map((v, i) => (i === safeOptIdx ? e.target.value : v)))
                }
                style={{ flex: 1 }}
              />
              <div className="actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Move up"
                  onClick={() => {
                    moveOption(safeOptIdx, -1);
                    setSelectedOptIdx(Math.max(0, safeOptIdx - 1));
                  }}
                  disabled={safeOptIdx === 0}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Move down"
                  onClick={() => {
                    moveOption(safeOptIdx, 1);
                    setSelectedOptIdx(Math.min(consultationTypes.length - 1, safeOptIdx + 1));
                  }}
                  disabled={safeOptIdx === consultationTypes.length - 1}
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    if (!window.confirm(`Delete consultation option "${consultationTypes[safeOptIdx]}"?`)) return;
                    setConsultationTypes((prev) => prev.filter((_, i) => i !== safeOptIdx));
                    setSelectedOptIdx(Math.max(0, safeOptIdx - 1));
                  }}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          </>
        )}
        <div className="actions">
          <input
            value={newOption}
            onChange={(e) => setNewOption(e.target.value)}
            placeholder="Add new consultation option..."
            style={{ minWidth: '240px' }}
          />
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              if (!newOption.trim()) return;
              setConsultationTypes((prev) => [...prev, newOption.trim()]);
              setNewOption('');
            }}
          >
            <Plus size={16} /> Add Option
          </button>
        </div>
      </div>

      <div className="actions">
        <button className="button" type="submit" disabled={busy}>
          Save &amp; Publish All Contact Changes
        </button>
        <Link className="button button-outline" href="/contact" target="_blank">
          View Contact Page
        </Link>
      </div>
    </form>
  );
}

/* ============================================================================
 * 5. BANNER PAGE EDITOR
 * ========================================================================== */
export function BannerPageEditor({
  companyData,
  companyEntry,
  initialItems,
}: {
  companyData: Company;
  companyEntry?: CompanyPtr;
  initialItems: string[];
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();
  const [compPtr, setCompPtr] = useState(companyEntry);
  const [items, setItems] = useState<string[]>(initialItems);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [newItem, setNewItem] = useState('');
  const safeIdx = Math.min(selectedIdx, Math.max(0, items.length - 1));

  function moveItem(idx: number, dir: -1 | 1) {
    const next = [...items];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next);
    setSelectedIdx(target);
  }

  async function saveBanner(e: FormEvent) {
    e.preventDefault();
    const cleaned = items.map((s) => s.trim()).filter(Boolean);
    const res = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'company',
        slug: 'company',
        action: 'publish',
        ...(compPtr ? { id: compPtr.id, revision: compPtr.revision } : {}),
        data: {
          ...companyData,
          bannerItems: cleaned,
          approved: true,
        },
      },
      'Top banner highlights published across the website.',
    );
    if (res?.id) setCompPtr({ id: res.id, revision: res.revision });
  }

  return (
    <form className="form-stack" onSubmit={saveBanner}>
      <StatusBanner status={status} error={error} />

      <div className="panel form-stack">
        <h2>Top Announcement Banner ({items.length})</h2>
        <p className="muted">Select a banner highlight from the dropdown to edit, reorder, or delete it, or add a new highlight below.</p>
        {items.length > 0 && (
          <>
            <label>
              Select Banner Highlight to Edit
              <select value={safeIdx} onChange={(e) => setSelectedIdx(Number(e.target.value))}>
                {items.map((item, idx) => (
                  <option key={`${item}-${idx}`} value={idx}>
                    {idx + 1}. {item.slice(0, 75) || '(Empty)'}
                  </option>
                ))}
              </select>
            </label>
            <div className="record">
              <input
                value={items[safeIdx] ?? ''}
                onChange={(e) => setItems((prev) => prev.map((v, i) => (i === safeIdx ? e.target.value : v)))}
                maxLength={200}
                style={{ flex: 1 }}
              />
              <div className="actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Move up"
                  onClick={() => moveItem(safeIdx, -1)}
                  disabled={safeIdx === 0}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Move down"
                  onClick={() => moveItem(safeIdx, 1)}
                  disabled={safeIdx === items.length - 1}
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    if (!window.confirm(`Delete banner highlight "${items[safeIdx]}"?`)) return;
                    setItems((prev) => prev.filter((_, i) => i !== safeIdx));
                    setSelectedIdx(Math.max(0, safeIdx - 1));
                  }}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          </>
        )}

        <div className="actions">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add new banner highlight..."
            maxLength={200}
            style={{ minWidth: '260px', flex: '1 1 260px' }}
          />
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              if (!newItem.trim() || items.length >= 20) return;
              const next = [...items, newItem.trim()];
              setItems(next);
              setSelectedIdx(next.length - 1);
              setNewItem('');
            }}
          >
            <Plus size={16} /> Add Banner Item
          </button>
        </div>

        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            Save &amp; Publish Banner
          </button>
          <Link className="button button-outline" href="/" target="_blank">
            View Website
          </Link>
        </div>
      </div>
    </form>
  );
}

/* ============================================================================
 * 6. SOCIAL MEDIAS PAGE EDITOR
 * ========================================================================== */
export function SocialMediasPageEditor({
  companyData,
  companyEntry,
}: {
  companyData: Company;
  companyEntry?: CompanyPtr;
}) {
  const { busy, status, error, setStatus, setError, post } = useStatus();
  const [compPtr, setCompPtr] = useState(companyEntry);
  const [instagramFollowers, setInstagramFollowers] = useState(companyData.instagramFollowers || '1.5K');
  const [facebookFollowers, setFacebookFollowers] = useState(companyData.facebookFollowers || '1.2K');
  const [youtubeSubscribers, setYoutubeSubscribers] = useState(companyData.youtubeSubscribers || '1K');
  const [instagram, setInstagram] = useState(companyData.instagram || '');
  const [facebook, setFacebook] = useState(companyData.facebook || '');
  const [youtube, setYoutube] = useState(companyData.youtube || '');

  async function saveSocialMedias(e: FormEvent) {
    e.preventDefault();
    const res = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'company',
        slug: 'company',
        action: 'publish',
        ...(compPtr ? { id: compPtr.id, revision: compPtr.revision } : {}),
        data: {
          ...companyData,
          instagramFollowers: instagramFollowers.trim() || '1.5K',
          facebookFollowers: facebookFollowers.trim() || '1.2K',
          youtubeSubscribers: youtubeSubscribers.trim() || '1K',
          instagram,
          facebook,
          youtube,
          approved: true,
        },
      },
      'Social media followers and links published to Home page.',
    );
    if (res?.id) setCompPtr({ id: res.id, revision: res.revision });
  }

  return (
    <form className="form-stack" onSubmit={saveSocialMedias}>
      <StatusBanner status={status} error={error} />

      <div className="panel form-stack">
        <h2>Home Page Social Media Followers</h2>
        <p className="muted">Update follower/subscriber counts and links displayed in the Home page social cards.</p>
        <div className="form-grid">
          <label>
            Instagram Followers
            <input
              value={instagramFollowers}
              onChange={(e) => setInstagramFollowers(e.target.value)}
              placeholder="e.g. 1.5K"
              maxLength={30}
              required
            />
          </label>
          <label>
            Instagram HTTPS Link
            <input type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
          </label>
          <label>
            Facebook Followers
            <input
              value={facebookFollowers}
              onChange={(e) => setFacebookFollowers(e.target.value)}
              placeholder="e.g. 1.2K"
              maxLength={30}
              required
            />
          </label>
          <label>
            Facebook HTTPS Link
            <input type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} />
          </label>
          <label>
            YouTube Subscribers
            <input
              value={youtubeSubscribers}
              onChange={(e) => setYoutubeSubscribers(e.target.value)}
              placeholder="e.g. 1K"
              maxLength={30}
              required
            />
          </label>
          <label>
            YouTube HTTPS Link
            <input type="url" value={youtube} onChange={(e) => setYoutube(e.target.value)} />
          </label>
        </div>

        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            Save &amp; Publish Social Medias
          </button>
          <Link className="button button-outline" href="/" target="_blank">
            View Home Page
          </Link>
        </div>
      </div>
    </form>
  );
}
