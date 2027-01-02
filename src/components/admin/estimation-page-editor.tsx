'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Calculator, ChevronDown } from 'lucide-react';
import type { Company, Content } from '@/lib/content-schema';
import { inr, sqft, type Catalog, type Report } from '@/lib/estimate';
import { TAMIL_NADU_DISTRICTS } from '@/components/contact-whatsapp-wizard';
import { publishResidentialCatalog } from '@/components/admin/site-customization-editors';

type PagePtr = { id: string; revision: number; published: boolean; data: Content };
type CompanyPtr = { id: string; revision: number };
type FaqRow = { id: string; slug: string; revision: number; published: boolean; data: Content };
type Tier = Catalog['tiers'][number];
type Extra = Catalog['extras'][number];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 55);

const lines = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

export function EstimationPageEditor({
  pageEntry,
  initialCatalog,
  activeRatePtr,
  companyData,
  companyEntry,
  faqs,
  canPublish,
}: {
  pageEntry?: PagePtr;
  initialCatalog: Catalog;
  activeRatePtr?: { id: string; revision: number };
  companyData: Company;
  companyEntry?: CompanyPtr;
  faqs: FaqRow[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);

  const [pagePtr, setPagePtr] = useState(pageEntry);
  const [compPtr, setCompPtr] = useState(companyEntry);
  const [ratePtr, setRatePtr] = useState(activeRatePtr);

  // 1. Page Header & Disclaimer
  const [pageTitle, setPageTitle] = useState(pageEntry?.data.title || 'House construction cost calculator');
  const [pageSummary, setPageSummary] = useState(
    pageEntry?.data.summary || 'Plan your build floor by floor. Compare FM Builders packages and build an itemised estimate.',
  );
  const [disclaimer, setDisclaimer] = useState(initialCatalog.disclaimer);

  // 2. Packages / Tiers
  const [tiers, setTiers] = useState<Tier[]>(initialCatalog.tiers);
  const [showPackages, setShowPackages] = useState(true);
  const [selectedTierId, setSelectedTierId] = useState('');

  // 3. Add-ons / Extras
  const [extras, setExtras] = useState<Extra[]>(initialCatalog.extras);
  const [showExtras, setShowExtras] = useState(true);
  const [selectedExtraId, setSelectedExtraId] = useState('');

  // 4. Geometry limits
  const [geometry, setGeometry] = useState(initialCatalog.geometry);

  // 5. Districts
  const [districts, setDistricts] = useState<string[]>(
    companyData.calculatorDistricts.length ? companyData.calculatorDistricts : [...TAMIL_NADU_DISTRICTS],
  );
  const [newDistrict, setNewDistrict] = useState('');

  // 6. FAQs
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQ, setEditFaqQ] = useState('');
  const [editFaqA, setEditFaqA] = useState('');

  // 7. Live test preview
  const [sampleArea, setSampleArea] = useState('1200');
  const [sampleTier, setSampleTier] = useState(initialCatalog.tiers[0]?.id || 'standard');
  const [previewReport, setPreviewReport] = useState<Report | null>(null);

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

  function buildCatalog(): Catalog {
    return {
      ...initialCatalog,
      tiers,
      extras,
      geometry,
      disclaimer: disclaimer.trim(),
    };
  }

  function addTier() {
    const idx = tiers.length + 1;
    const id = `package-${idx}-${Date.now().toString(36).slice(-3)}`;
    setTiers((prev) => [
      ...prev,
      {
        id,
        name: `New Package ${idx}`,
        description: 'Custom construction package.',
        ratePaise: 260_000,
        upperFloorRatePaise: null,
        minimumPaise: 0,
        unit: 'area',
        eligible: true,
        includes: [],
        excludes: ['Applicable taxes and optional work are confirmed in the detailed quote.'],
        tax: { mode: 'unknown', bps: 0 },
        specs: {},
      },
    ]);
    setSelectedTierId(id);
    setShowPackages(true);
  }

  function updateTier(i: number, patch: Partial<Tier>) {
    setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  }

  function removeTier(i: number) {
    if (tiers.length <= 1) {
      setError(true);
      setStatus('At least one package is required for the calculator.');
      return;
    }
    if (!window.confirm(`Delete package "${tiers[i].name}"?`)) return;
    const targetId = tiers[i].id;
    setTiers((prev) => prev.filter((_, idx) => idx !== i));
    if (selectedTierId === targetId) setSelectedTierId('');
    setExtras((prev) =>
      prev.map((e) => ({
        ...e,
        included: e.included.filter((id) => id !== targetId),
        overrides: Object.fromEntries(Object.entries(e.overrides).filter(([k]) => k !== targetId)),
      })),
    );
  }

  function addExtra() {
    const idx = extras.length + 1;
    const id = `addon-${idx}-${Date.now().toString(36).slice(-3)}`;
    setExtras((prev) => [
      ...prev,
      {
        id,
        name: `New Add-on ${idx}`,
        description: 'Optional construction work item.',
        unit: 'fixed',
        ratePaise: 5_000_000,
        min: '1',
        max: '10',
        area: 'none',
        included: [],
        overrides: {},
        free: false,
        brackets: [],
        tax: { mode: 'unknown', bps: 0 },
      },
    ]);
    setSelectedExtraId(id);
    setShowExtras(true);
  }

  function updateExtra(i: number, patch: Partial<Extra>) {
    setExtras((prev) => prev.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  }

  function removeExtra(i: number) {
    if (!window.confirm(`Delete add-on "${extras[i].name}"?`)) return;
    const removedId = extras[i].id;
    if (selectedExtraId === removedId) setSelectedExtraId('');
    setExtras((prev) =>
      prev
        .filter((_, idx) => idx !== i)
        .map((e) => (e.requires === removedId ? { ...e, requires: undefined } : e)),
    );
  }

  async function saveAndPublishAll(e: FormEvent) {
    e.preventDefault();
    const config = buildCatalog();

    // 1. Page header
    const pRes = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'page',
        slug: 'estimation',
        action: canPublish ? 'publish' : 'save',
        ...(pagePtr ? { id: pagePtr.id, revision: pagePtr.revision } : {}),
        data: {
          ...(pagePtr?.data ?? {}),
          title: pageTitle.trim() || 'House construction cost calculator',
          summary: pageSummary.trim(),
          approved: true,
        },
      },
      'Saving header...',
    );
    if (pRes?.id) setPagePtr({ id: pRes.id, revision: pRes.revision, published: canPublish, data: { ...(pagePtr?.data ?? ({} as Content)), title: pageTitle, summary: pageSummary } });

    // 2. Districts in company settings
    const cRes = await post<{ id: string; revision: number }>(
      '/api/admin/content',
      {
        kind: 'company',
        slug: 'company',
        action: 'publish',
        ...(compPtr ? { id: compPtr.id, revision: compPtr.revision } : {}),
        data: {
          ...companyData,
          calculatorDistricts: districts.map((d) => d.trim()).filter(Boolean),
          approved: true,
        },
      },
      'Saving locations...',
    );
    if (cRes?.id) setCompPtr({ id: cRes.id, revision: cRes.revision });

    // 3. Publish residential catalog
    const rRes = await publishResidentialCatalog(
      post,
      ratePtr,
      config,
      'Get Estimation packages, add-ons, locations, and disclaimer published!',
    );
    if (rRes?.id) setRatePtr({ id: rRes.id, revision: rRes.revision });
  }

  async function runPreview() {
    const config = buildCatalog();
    const res = await post<{ report: Report }>(
      '/api/admin/rates',
      {
        action: 'preview',
        family: 'residential',
        config,
        input: { unit: 'sqft', floors: [sampleArea || '1000'], tier: sampleTier || tiers[0]?.id, extras: [] },
      },
      'Sample calculation updated below.',
    );
    if (res?.report) setPreviewReport(res.report);
  }

  async function addFaq() {
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    const slug = toSlug(`calc-faq-${newFaqQ}-${Date.now().toString(36)}`) || `calc-faq-${Date.now()}`;
    const res = await post(
      '/api/admin/content',
      {
        kind: 'faq',
        slug,
        action: canPublish ? 'publish' : 'save',
        data: {
          title: newFaqQ.trim(),
          summary: newFaqA.trim(),
          contexts: ['cost-calculator'],
          approved: true,
        },
      },
      'Calculator FAQ added.',
    );
    if (res) {
      setNewFaqQ('');
      setNewFaqA('');
    }
  }

  async function saveFaqEdit(faq: FaqRow) {
    const res = await post(
      '/api/admin/content',
      {
        kind: 'faq',
        slug: faq.slug,
        action: canPublish ? 'publish' : 'save',
        id: faq.id,
        revision: faq.revision,
        data: { ...faq.data, title: editFaqQ.trim(), summary: editFaqA.trim(), contexts: ['cost-calculator'], approved: true },
      },
      'FAQ updated.',
    );
    if (res) setEditingFaqId(null);
  }

  async function deleteFaq(faq: FaqRow) {
    if (!window.confirm(`Delete FAQ "${faq.data.title}"?`)) return;
    await post(
      '/api/admin/content',
      { kind: 'faq', slug: faq.slug, action: 'archive', id: faq.id, revision: faq.revision, data: faq.data },
      'FAQ deleted.',
    );
  }

  return (
    <form className="form-stack" onSubmit={saveAndPublishAll}>
      {status && (
        <p className={`notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>
          {status}
        </p>
      )}

      {/* 1. Packages / Tiers (Add, Edit, Delete) */}
      <div className="panel form-stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2>1. Construction Packages ({tiers.length})</h2>
            <p className="muted">Add, edit, or delete packages shown in Step 3 of the calculator.</p>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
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
            <button type="button" className="button button-outline" onClick={addTier}>
              <Plus size={16} /> Add Package
            </button>
          </div>
        </div>

        {showPackages && (
          <>
            <label>
              Select Package to Edit
              <select value={selectedTierId} onChange={(e) => setSelectedTierId(e.target.value)}>
                <option value="">Select a package...</option>
                {tiers.map((t, idx) => (
                  <option key={t.id} value={t.id}>
                    {t.name || `Package ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>

            {tiers.map((t, i) => (
              t.id !== selectedTierId ? null : (
          <div className="panel form-stack" key={t.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h3>{t.name || `Package ${i + 1}`}</h3>
              <button type="button" className="text-button" onClick={() => removeTier(i)}>
                <Trash2 size={14} /> Delete Package
              </button>
            </div>
            <div className="form-grid">
              <label>
                Package Name
                <input value={t.name} onChange={(e) => updateTier(i, { name: e.target.value })} required />
              </label>
              <label>
                Package ID (slug)
                <input
                  value={t.id}
                  onChange={(e) => updateTier(i, { id: toSlug(e.target.value) || t.id })}
                  required
                />
              </label>
              <label>
                Pricing Unit
                <select
                  value={t.unit}
                  onChange={(e) =>
                    updateTier(i, {
                      unit: e.target.value as Tier['unit'],
                      ratePaise: e.target.value === 'custom' ? null : t.ratePaise ?? 250_000,
                    })
                  }
                >
                  <option value="area">INR per sq.ft</option>
                  <option value="fixed">Fixed INR</option>
                  <option value="custom">Custom quote</option>
                </select>
              </label>
              {t.unit !== 'custom' && (
                <label>
                  Ground Floor Rate (₹)
                  <input
                    type="number"
                    min={1}
                    value={t.ratePaise !== null ? Math.round(t.ratePaise / 100) : 0}
                    onChange={(e) => updateTier(i, { ratePaise: Math.max(1, Math.round(e.target.valueAsNumber || 0)) * 100 })}
                    required
                  />
                </label>
              )}
              {t.unit === 'area' && (
                <label>
                  Upper Floor Rate (₹ / sq.ft, optional)
                  <input
                    type="number"
                    min={0}
                    value={t.upperFloorRatePaise != null ? Math.round(t.upperFloorRatePaise / 100) : ''}
                    placeholder="Same as ground floor"
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      updateTier(i, { upperFloorRatePaise: val ? Math.max(0, Math.round(Number(val) || 0)) * 100 : null });
                    }}
                  />
                </label>
              )}
            </div>
            <label>
              Description
              <textarea rows={2} value={t.description} onChange={(e) => updateTier(i, { description: e.target.value })} />
            </label>
            <div className="form-grid">
              <label>
                Inclusions (one per line)
                <textarea
                  rows={2}
                  defaultValue={t.includes.join('\n')}
                  onBlur={(e) => updateTier(i, { includes: lines(e.target.value) })}
                />
              </label>
              <label>
                Exclusions (one per line)
                <textarea
                  rows={2}
                  defaultValue={t.excludes.join('\n')}
                  onBlur={(e) => updateTier(i, { excludes: lines(e.target.value) })}
                />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={t.eligible} onChange={(e) => updateTier(i, { eligible: e.target.checked })} />
              <span>Active &amp; visible in Get Estimation calculator</span>
            </label>
          </div>
              )
        ))}
          </>
        )}
      </div>

      {/* 3. Optional Add-ons / Extras (Add, Edit, Delete) */}
      <div className="panel form-stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2>2. Optional Add-ons &amp; Extras ({extras.length})</h2>
            <p className="muted">Add, edit, or delete add-ons (Headroom, Sump, Septic Tank, Solar, Compound Wall, etc.).</p>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="text-button"
              aria-expanded={showExtras}
              aria-label={showExtras ? 'Hide Add-ons' : 'Show Add-ons'}
              onClick={() => setShowExtras((prev) => !prev)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{showExtras ? 'Hide' : 'Edit'}</span>
              <ChevronDown
                size={18}
                style={{
                  transform: showExtras ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>
            <button type="button" className="button button-outline" onClick={addExtra}>
              <Plus size={16} /> Add New Extra
            </button>
          </div>
        </div>

        {showExtras && (
          <>
            <label>
              Select Add-on to Edit
              <select value={selectedExtraId} onChange={(e) => setSelectedExtraId(e.target.value)}>
                <option value="">Select an add-on...</option>
                {extras.map((ex, idx) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name || `Add-on ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>

            {extras.map((ex, i) => (
              ex.id !== selectedExtraId ? null : (
          <div className="panel form-stack" key={ex.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <h3>{ex.name || `Add-on ${i + 1}`}</h3>
              <button type="button" className="text-button" onClick={() => removeExtra(i)}>
                <Trash2 size={14} /> Delete Add-on
              </button>
            </div>
            <div className="form-grid">
              <label>
                Add-on Name
                <input value={ex.name} onChange={(e) => updateExtra(i, { name: e.target.value })} required />
              </label>
              <label>
                Add-on ID
                <input value={ex.id} onChange={(e) => updateExtra(i, { id: toSlug(e.target.value) || ex.id })} required />
              </label>
              <label>
                Unit
                <select
                  value={ex.unit}
                  onChange={(e) =>
                    updateExtra(i, {
                      unit: e.target.value as Extra['unit'],
                      useTierRate: e.target.value === 'sqft' ? ex.useTierRate : false,
                      area: e.target.value === 'sqft' ? ex.area : 'none',
                    })
                  }
                >
                  <option value="fixed">Fixed item</option>
                  <option value="sqft">Per sq.ft</option>
                  <option value="litre">Per litre</option>
                  <option value="rft">Per running foot (rft)</option>
                  <option value="household">Per household</option>
                </select>
              </label>
              <label>
                Rate (₹ per unit)
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="number"
                    min={0}
                    disabled={Boolean(ex.useTierRate) || ex.free}
                    value={ex.ratePaise !== null ? Math.round(ex.ratePaise / 100) : ''}
                    placeholder={ex.useTierRate ? 'Uses package rate' : 'Custom quote (no fixed price)'}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      updateExtra(i, {
                        ratePaise: raw === '' ? null : Math.max(0, Math.round(Number(raw) || 0)) * 100,
                      });
                    }}
                  />
                  {!ex.useTierRate && !ex.free && ex.ratePaise !== null && (
                    <button
                      type="button"
                      className="text-button"
                      style={{ whiteSpace: 'nowrap' }}
                      onClick={() => updateExtra(i, { ratePaise: null })}
                    >
                      Remove price
                    </button>
                  )}
                </div>
              </label>
              <label>
                Minimum Quantity
                <input value={ex.min} onChange={(e) => updateExtra(i, { min: e.target.value || '1' })} required />
              </label>
              <label>
                Maximum Quantity
                <input value={ex.max} onChange={(e) => updateExtra(i, { max: e.target.value || '100' })} required />
              </label>
            </div>
            <label>
              Description
              <textarea rows={2} value={ex.description} onChange={(e) => updateExtra(i, { description: e.target.value })} />
            </label>
            <div className="actions">
              {ex.unit === 'sqft' && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={Boolean(ex.useTierRate)}
                    onChange={(e) =>
                      updateExtra(i, {
                        useTierRate: e.target.checked,
                        ratePaise: e.target.checked ? null : ex.ratePaise ?? (ex.id === 'staircase-headroom' ? 220_000 : 250_000),
                      })
                    }
                  />
                  <span>Use selected package rate</span>
                </label>
              )}
              <label className="check">
                <input
                  type="checkbox"
                  checked={ex.free}
                  onChange={(e) => updateExtra(i, { free: e.target.checked, ratePaise: e.target.checked ? 0 : ex.ratePaise || 10_000 })}
                />
                <span>Free / ₹0 included item</span>
              </label>
            </div>
          </div>
              )
        ))}
          </>
        )}
      </div>

      {/* 4. Site Limits & Locations Dropdown */}
      <div className="panel form-stack">
        <h2>3. Site Dimension Limits &amp; Locations Dropdown</h2>
        <div className="form-grid">
          <label>
            Min Floors
            <input
              type="number"
              min={1}
              max={4}
              value={geometry.floors.min}
              onChange={(e) => setGeometry({ ...geometry, floors: { ...geometry.floors, min: e.target.valueAsNumber || 1 } })}
            />
          </label>
          <label>
            Max Floors
            <input
              type="number"
              min={1}
              max={4}
              value={geometry.floors.max}
              onChange={(e) => setGeometry({ ...geometry, floors: { ...geometry.floors, max: e.target.valueAsNumber || 4 } })}
            />
          </label>
          <label>
            Min Floor Area (sq.ft)
            <input
              type="number"
              min={10}
              value={geometry.minFloor}
              onChange={(e) => setGeometry({ ...geometry, minFloor: e.target.valueAsNumber || 10 })}
            />
          </label>
          <label>
            Max Floor Area (sq.ft)
            <input
              type="number"
              min={100}
              value={geometry.maxFloor}
              onChange={(e) => setGeometry({ ...geometry, maxFloor: e.target.valueAsNumber || 100000 })}
            />
          </label>
        </div>

        <h3 style={{ marginTop: '8px' }}>Districts / Locations Dropdown ({districts.length})</h3>
        <div className="actions" style={{ flexWrap: 'wrap' }}>
          <input
            value={newDistrict}
            onChange={(e) => setNewDistrict(e.target.value)}
            placeholder="Add district or town..."
            style={{ minWidth: '220px' }}
          />
          <button
            type="button"
            className="button button-outline button-small"
            onClick={() => {
              if (!newDistrict.trim()) return;
              if (!districts.includes(newDistrict.trim())) setDistricts((prev) => [...prev, newDistrict.trim()]);
              setNewDistrict('');
            }}
          >
            <Plus size={15} /> Add Location
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
          {districts.map((d, idx) => (
            <span
              key={`${d}-${idx}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 10px',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                background: '#f8fafc',
                fontSize: '0.85rem',
              }}
            >
              {d}
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Remove location "${d}"?`)) {
                    setDistricts((prev) => prev.filter((_, i) => i !== idx));
                  }
                }}
                aria-label={`Remove ${d}`}
                style={{ border: 0, background: 'transparent', color: '#c40000', padding: 0, fontWeight: 700 }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* 5. Live Sample Test */}
      <div className="panel form-stack">
        <h2>4. Test Sample Calculation</h2>
        <div className="form-grid">
          <label>
            Sample Built-up Area (sq.ft)
            <input type="number" min={100} value={sampleArea} onChange={(e) => setSampleArea(e.target.value)} />
          </label>
          <label>
            Test Package
            <select value={sampleTier} onChange={(e) => setSampleTier(e.target.value)}>
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button type="button" className="button button-outline" onClick={runPreview} disabled={busy}>
            <Calculator size={16} /> Calculate Sample Preview
          </button>
        </div>
        {previewReport && (
          <p className="notice">
            {sqft(previewReport.measuredArea)} · {previewReport.tier} · Total:{' '}
            <strong>{previewReport.totalPaise === null ? 'Custom quote' : inr(previewReport.totalPaise)}</strong>
          </p>
        )}
      </div>

      <div className="actions">
        <button className="button" type="submit" disabled={busy}>
          Save &amp; Publish All Estimation Changes
        </button>
        <Link className="button button-outline" href="/cost-calculator" target="_blank">
          View Get Estimation Page
        </Link>
      </div>

      {/* 5. Planning Your Budget FAQs */}
      <div className="panel form-stack">
        <h2>5. Planning Your Budget FAQs ({faqs.length})</h2>
        <p className="muted">Add, edit, or delete the questions shown below the calculator.</p>
        {faqs.map((f) => (
          <div className="record" key={f.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {editingFaqId === f.id ? (
              <div className="form-stack">
                <label>
                  Question
                  <input value={editFaqQ} onChange={(e) => setEditFaqQ(e.target.value)} />
                </label>
                <label>
                  Answer
                  <textarea rows={2} value={editFaqA} onChange={(e) => setEditFaqA(e.target.value)} />
                </label>
                <div className="actions">
                  <button type="button" className="button button-small" onClick={() => saveFaqEdit(f)} disabled={busy}>
                    Save FAQ
                  </button>
                  <button type="button" className="button button-outline button-small" onClick={() => setEditingFaqId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div>
                  <strong>{f.data.title}</strong>
                  <p className="muted">{f.data.summary}</p>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="button button-outline button-small"
                    onClick={() => {
                      setEditingFaqId(f.id);
                      setEditFaqQ(f.data.title);
                      setEditFaqA(f.data.summary);
                    }}
                  >
                    Edit
                  </button>
                  <button type="button" className="text-button" onClick={() => deleteFaq(f)} disabled={busy}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        <div className="form-stack" style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
          <label>
            New FAQ Question
            <input value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} placeholder="e.g. Are approval fees included?" />
          </label>
          <label>
            New FAQ Answer
            <textarea rows={2} value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} placeholder="Explain clearly..." />
          </label>
          <div className="actions">
            <button type="button" className="button button-outline" onClick={addFaq} disabled={busy}>
              <Plus size={16} /> Add Calculator FAQ
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
