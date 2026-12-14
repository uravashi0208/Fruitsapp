import { useEffect, useState } from 'react';
import { API_BASE } from '../api/client';

export interface SiteSettings {
  siteName?: string; address?: string; email?: string; phone?: string;
  twitterLink?: string; facebookLink?: string; instagramLink?: string; aboutUs?: string;
}

/** Public site settings (footer, contact...). Fetched once per page load and cached. */
let cache: SiteSettings | null = null;

export const useSiteSettings = (): SiteSettings => {
  const [settings, setSettings] = useState<SiteSettings>(cache ?? {});
  useEffect(() => {
    if (cache) return;
    fetch(`${API_BASE}/api/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => { if (json?.success && json.data) { cache = json.data; setSettings(json.data); } })
      .catch(() => {});
  }, []);
  return settings;
};
