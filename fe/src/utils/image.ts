import { API_BASE } from '../api/client';

/** Turn an API image path into a usable URL (absolute, local /images, data: or API-relative). */
export const resolveImage = (src?: string | null, fallback = '/images/image_1.jpg'): string => {
  if (!src) return fallback;
  if (/^(https?:|data:|\/images)/.test(src)) return src;
  return `${API_BASE}${src}`;
};
