'use client';

// Per-page platform mapping (Facebook publishing status, Instagram account, LinkedIn company page,
// X account). Shown on the Clients tab, grouped by client. Accounts themselves are connected on the
// Platform Connections tab.

import { useCallback, useEffect, useRef, useState } from 'react';
import { LinkedInMappingCell, XMappingCell, type LinkedInOrg, type SocialConnection } from './SocialAccounts';

export interface MappingPage {
  id: string;
  location_name: string;
  location_number: string | null;
  facebook_page_id: string;
  client_id: string | null;
  ig_user_id?: string | null;
  ig_username?: string | null;
  linkedin_org_id?: string | null;
  linkedin_org_name?: string | null;
  linkedin_connection_id?: string | null;
  x_connection_id?: string | null;
  x_username?: string | null;
  linkedin_connection_status?: string | null;
  x_connection_status?: string | null;
  fb_publish_ready?: boolean;
  fb_token_status?: string | null;
  fb_publish_problem?: string | null;
}

export type LoadOrgs = (connectionId: string) => Promise<{ orgs: LinkedInOrg[] } | { error: string; needsReauth?: boolean }>;

/** Loads pages (with mapping fields) and connected LinkedIn / X accounts. */
export function usePlatformMapping() {
  const [pages, setPages] = useState<MappingPage[]>([]);
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const orgCache = useRef(new Map<string, LinkedInOrg[]>());

  const reload = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([
        fetch('/api/pages', { cache: 'no-store' }),
        fetch('/api/social/connections', { cache: 'no-store' }),
      ]);
      if (p.ok) setPages(((await p.json().catch(() => ({}))).pages) || []);
      if (c.ok) {
        const data = await c.json().catch(() => ({}));
        setConnections(Array.isArray(data.connections) ? data.connections : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const loadOrgs: LoadOrgs = useCallback(async (connectionId) => {
    const cached = orgCache.current.get(connectionId);
    if (cached) return { orgs: cached };
    try {
      const res = await fetch(`/api/linkedin/organizations?connection_id=${encodeURIComponent(connectionId)}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.needs_reauth === true) {
        return { error: typeof data.error === 'string' ? data.error : 'This LinkedIn sign-in has expired.', needsReauth: true };
      }
      if (!res.ok) {
        return { error: res.status === 502 ? 'LinkedIn did not answer. Try again in a minute.' : typeof data.error === 'string' ? data.error : 'Could not load LinkedIn company pages' };
      }
      const orgs: LinkedInOrg[] = Array.isArray(data.organizations) ? data.organizations : [];
      orgCache.current.set(connectionId, orgs);
      return { orgs };
    } catch {
      return { error: 'Could not load LinkedIn company pages' };
    }
  }, []);

  return { pages, connections, loading, reload, loadOrgs };
}

export function FacebookPublishCell({ page }: { page: MappingPage }) {
  const status = page.fb_publish_ready
    ? { text: 'ready to publish', cls: 'text-green-700' }
    : page.fb_token_status === 'needs_reauth'
      ? { text: 'reconnect needed (Inbox → Connect pages)', cls: 'text-red-700' }
      : page.fb_token_status
        ? { text: 'missing posting permission (Inbox → Connect pages)', cls: 'text-amber-700' }
        : { text: 'not connected (Inbox → Connect pages)', cls: 'text-red-700' };
  return (
    <div className="text-xs text-gray-600 flex flex-wrap items-center gap-2">
      <span className="font-semibold text-[#1877f2]">Facebook</span>
      <span className={status.cls} title={page.fb_publish_problem || ''}>{status.text}</span>
    </div>
  );
}

function InstagramCell({ page }: { page: MappingPage }) {
  return (
    <div className="text-xs flex items-center gap-2">
      <span className="font-semibold text-pink-700">Instagram</span>
      <span className={page.ig_user_id ? 'text-gray-800' : 'text-gray-400'}>
        {page.ig_user_id ? (page.ig_username ? `@${page.ig_username}` : `account ${page.ig_user_id}`) : 'not linked'}
      </span>
    </div>
  );
}

/** One page with its four platform controls. */
export function PagePlatformRow({ page, connections, isAdmin, loadOrgs, onSaved }: {
  page: MappingPage;
  connections: SocialConnection[];
  isAdmin: boolean;
  loadOrgs: LoadOrgs;
  onSaved: () => void;
}) {
  return (
    <li className="py-2">
      <div className="text-sm font-medium text-gray-900">
        {page.location_number ? `${page.location_number} · ` : ''}{page.location_name}
      </div>
      <div className="mt-1 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <FacebookPublishCell page={page} />
        <InstagramCell page={page} />
        <LinkedInMappingCell page={page} connections={connections} isAdmin={isAdmin} loadOrgs={loadOrgs} onSaved={onSaved} />
        <XMappingCell page={page} connections={connections} isAdmin={isAdmin} onSaved={onSaved} />
      </div>
    </li>
  );
}

/** A titled list of pages with their platform controls. */
export function PagePlatformList({ title, pages, connections, isAdmin, loadOrgs, onSaved, emptyText }: {
  title: string;
  pages: MappingPage[];
  connections: SocialConnection[];
  isAdmin: boolean;
  loadOrgs: LoadOrgs;
  onSaved: () => void;
  emptyText: string;
}) {
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();
  const visible = pages
    .filter((p) => !q || [p.location_name, p.location_number, p.facebook_page_id].some((v) => (v || '').toLowerCase().includes(q)))
    .sort((a, b) => a.location_name.localeCompare(b.location_name, undefined, { sensitivity: 'base' }));
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-700 mr-auto">{title} ({pages.length})</span>
        {pages.length > 5 && (
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find a page…"
            aria-label={`Find a page in ${title}`} className="border border-gray-300 rounded px-2 py-1 text-xs bg-white" />
        )}
      </div>
      {pages.length === 0 ? (
        <p className="py-2 text-xs text-gray-500">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-gray-200 max-h-96 overflow-auto">
          {visible.map((p) => (
            <PagePlatformRow key={p.id} page={p} connections={connections} isAdmin={isAdmin} loadOrgs={loadOrgs} onSaved={onSaved} />
          ))}
          {visible.length === 0 && <li className="py-2 text-xs text-gray-500">No pages match.</li>}
        </ul>
      )}
    </div>
  );
}
