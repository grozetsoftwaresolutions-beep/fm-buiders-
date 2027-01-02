'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Company, Content } from '@/lib/content-schema';

function toSlug(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type StoryRow = {
  id: string;
  slug: string;
  revision: number;
  published: boolean;
  data: Content;
};

export function HomePageEditor({
  homeEntry,
  companyData,
  companyEntry,
  stories,
  assets,
  canPublish,
}: {
  homeEntry?: { id: string; revision: number; published: boolean; data: Content };
  companyData: Company;
  companyEntry?: { id: string; revision: number };
  stories: StoryRow[];
  assets: { id: string; alt: string }[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const [heroTitle, setHeroTitle] = useState(
    homeEntry?.data.title || 'Where visionary architecture meets unyielding craftsmanship.',
  );
  const [heroSummary, setHeroSummary] = useState(
    homeEntry?.data.summary ||
      `Plan, design and build with a civil engineering team based in ${companyData.locality}, serving house owners across the ${companyData.region}.`,
  );
  const [projectsCount, setProjectsCount] = useState(companyData.projectsCount || '220+');
  const [completedArea, setCompletedArea] = useState(companyData.completedArea || '187,000+');
  const [maintenanceText, setMaintenanceText] = useState(companyData.maintenanceText || '6 months');
  const [homePtr, setHomePtr] = useState(
    homeEntry ? { id: homeEntry.id, revision: homeEntry.revision } : undefined,
  );
  const [compData, setCompData] = useState(companyData);

  const [storiesEyebrow, setStoriesEyebrow] = useState(
    companyData.storiesEyebrow || '200+ house owners',
  );
  const [storiesHeading, setStoriesHeading] = useState(
    companyData.storiesHeading || 'House owner stories & construction insights',
  );
  const [compPtr, setCompPtr] = useState(companyEntry);

  const [videoTitle, setVideoTitle] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [videoPlatform, setVideoPlatform] = useState<'YouTube' | 'Instagram' | 'Facebook'>('YouTube');
  const [videoCover, setVideoCover] = useState('');

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);

  async function sendContent(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setStatus('');
    setError(false);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(true);
        setStatus(json.error || 'Could not save changes.');
        return null;
      }
      setStatus(successMsg);
      router.refresh();
      return json;
    } catch {
      setError(true);
      setStatus('Request failed. Please try again.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function saveHeroText(e: FormEvent) {
    e.preventDefault();
    const baseData: Partial<Content> = homeEntry?.data ?? {};
    const heroReply = await sendContent(
      {
        kind: 'page',
        slug: 'home',
        action: canPublish ? 'publish' : 'save',
        id: homePtr?.id,
        revision: homePtr?.revision,
        data: {
          ...baseData,
          title: heroTitle.trim(),
          summary: heroSummary.trim(),
          approved: true,
        },
      },
      'Saving hero text...',
    );
    if (!heroReply?.id) return;
    setHomePtr({ id: heroReply.id, revision: heroReply.revision });

    const nextCompData = {
      ...compData,
      projectsCount: projectsCount.trim() || '220+',
      completedArea: completedArea.trim() || '187,000+',
      maintenanceText: maintenanceText.trim() || '6 months',
    };
    const compReply = await sendContent(
      {
        kind: 'company',
        slug: 'company',
        action: canPublish ? 'publish' : 'save',
        id: compPtr?.id,
        revision: compPtr?.revision,
        data: {
          ...nextCompData,
          approved: true,
        },
      },
      canPublish ? 'Home page hero text and stats published.' : 'Home page hero text and stats saved as draft.',
    );
    if (compReply?.id) {
      setCompPtr({ id: compReply.id, revision: compReply.revision });
      setCompData(nextCompData);
    }
  }

  async function saveStoriesHeading(e: FormEvent) {
    e.preventDefault();
    const nextCompData = {
      ...compData,
      storiesEyebrow: storiesEyebrow.trim() || '200+ house owners',
      storiesHeading: storiesHeading.trim() || 'House owner stories & construction insights',
    };
    const reply = await sendContent(
      {
        kind: 'company',
        slug: 'company',
        action: canPublish ? 'publish' : 'save',
        id: compPtr?.id,
        revision: compPtr?.revision,
        data: {
          ...nextCompData,
          approved: true,
        },
      },
      'Stories heading updated across Home and About pages.',
    );
    if (reply?.id) {
      setCompPtr({ id: reply.id, revision: reply.revision });
      setCompData(nextCompData);
    }
  }

  async function addStoryVideo(e: FormEvent) {
    e.preventDefault();
    if (!videoTitle.trim() || !videoLink.trim()) return;
    const slug = toSlug(`${videoTitle}-${Date.now().toString(36)}`).slice(0, 80) || `story-${Date.now()}`;
    const reply = await sendContent(
      {
        kind: 'testimonial',
        slug,
        action: canPublish ? 'publish' : 'save',
        data: {
          title: videoTitle.trim(),
          summary: `${videoPlatform} story video`,
          link: videoLink.trim(),
          platform: videoPlatform,
          images: videoCover ? [videoCover] : [],
          consent: 'Admin upload',
          approved: true,
        },
      },
      canPublish ? 'Story video published to Home & About pages.' : 'Story video saved as draft.',
    );
    if (reply) {
      setVideoTitle('');
      setVideoLink('');
      setVideoCover('');
    }
  }

  async function publishStory(story: StoryRow) {
    await sendContent(
      {
        kind: 'testimonial',
        slug: story.slug,
        action: 'publish',
        id: story.id,
        revision: story.revision,
        data: { ...story.data, approved: true },
      },
      'Story video published.',
    );
  }

  async function deleteStory(story: StoryRow) {
    if (!window.confirm(`Delete "${story.data.title}" from House owner stories?`)) return;
    await sendContent(
      {
        kind: 'testimonial',
        slug: story.slug,
        action: 'archive',
        id: story.id,
        revision: story.revision,
        data: story.data,
      },
      'Story video deleted.',
    );
  }

  return (
    <div className="form-stack">
      {status && (
        <p className={`notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>
          {status}
        </p>
      )}

      <form className="panel form-stack" onSubmit={saveHeroText}>
        <h2>1. Home Page — First Page (Hero) Text</h2>
        <p className="muted">Edit the main headline and intro text shown at the top of the Home page.</p>
        <label>
          Main headline
          <input
            value={heroTitle}
            onChange={(e) => setHeroTitle(e.target.value)}
            required
            minLength={2}
            maxLength={160}
          />
        </label>
        <label>
          Intro text
          <textarea
            rows={3}
            value={heroSummary}
            onChange={(e) => setHeroSummary(e.target.value)}
            maxLength={2400}
          />
        </label>
        <div className="form-grid">
          <label>
            Projects count
            <input
              value={projectsCount}
              onChange={(e) => setProjectsCount(e.target.value)}
              placeholder="220+"
              maxLength={30}
              required
            />
          </label>
          <label>
            Sq. ft. completed
            <input
              value={completedArea}
              onChange={(e) => setCompletedArea(e.target.value)}
              placeholder="187,000+"
              maxLength={30}
              required
            />
          </label>
          <label>
            Maintenance-free
            <input
              value={maintenanceText}
              onChange={(e) => setMaintenanceText(e.target.value)}
              placeholder="6 months"
              maxLength={40}
              required
            />
          </label>
        </div>
        <div className="actions">
          <button className="button" type="submit" disabled={busy}>
            {canPublish ? 'Save & Publish Hero Text' : 'Save Hero Draft'}
          </button>
          <Link className="button button-outline" href="/" target="_blank">
            View Home Page
          </Link>
        </div>
      </form>

      <div className="panel form-stack">
        <h2>2. House Owner Stories &amp; Construction Insights</h2>
        <p className="muted">
          Updating the section heading here automatically updates it on the Home page, About page, and everywhere else it appears.
        </p>

        <form className="form-stack" onSubmit={saveStoriesHeading}>
          <div className="form-grid">
            <label>
              Eyebrow text
              <input
                value={storiesEyebrow}
                onChange={(e) => setStoriesEyebrow(e.target.value)}
                maxLength={80}
                required
              />
            </label>
            <label>
              Section heading
              <input
                value={storiesHeading}
                onChange={(e) => setStoriesHeading(e.target.value)}
                maxLength={160}
                required
              />
            </label>
          </div>
          <div className="actions">
            <button className="button button-outline" type="submit" disabled={busy}>
              Update Heading Everywhere
            </button>
          </div>
        </form>

        <hr />

        <form className="form-stack" onSubmit={addStoryVideo}>
          <h3>Upload New Story Video</h3>
          <div className="form-grid">
            <label>
              Video title
              <input
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="e.g. Kumbakonam Handover Story"
                required
                minLength={2}
                maxLength={160}
              />
            </label>
            <label>
              Video HTTPS link
              <input
                type="url"
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                placeholder="https://youtube.com/shorts/..."
                required
              />
            </label>
          </div>

          <fieldset>
            <legend>Select Platform Logo</legend>
            <div className="actions">
              {(['YouTube', 'Instagram', 'Facebook'] as const).map((plat) => (
                <label className="check" key={plat}>
                  <input
                    type="radio"
                    name="storyPlatform"
                    checked={videoPlatform === plat}
                    onChange={() => setVideoPlatform(plat)}
                  />
                  <span>{plat}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {assets.length > 0 && (
            <label>
              Cover image (optional)
              <select value={videoCover} onChange={(e) => setVideoCover(e.target.value)}>
                <option value="">Default site cover</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.alt}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="actions">
            <button className="button" type="submit" disabled={busy}>
              {canPublish ? 'Publish Video' : 'Save Video Draft'}
            </button>
          </div>
        </form>

        {stories.length > 0 && (
          <div className="record-list">
            {stories.map((story) => (
              <article className="record" key={story.id}>
                <div>
                  <h3>{story.data.title}</h3>
                  <p>
                    {story.data.platform || 'Auto'} · {story.published ? 'Published' : 'Draft'} ·{' '}
                    {story.data.link}
                  </p>
                </div>
                <div className="actions">
                  {canPublish && !story.published && (
                    <button
                      type="button"
                      className="button button-outline button-small"
                      disabled={busy}
                      onClick={() => void publishStory(story)}
                    >
                      Publish
                    </button>
                  )}
                  <Link className="button button-outline button-small" href={`/admin/content/testimonial/${story.id}`}>
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="button button-outline button-small"
                    disabled={busy}
                    onClick={() => void deleteStory(story)}
                  >
                    Delete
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
