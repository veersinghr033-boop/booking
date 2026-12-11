const PRODUCTION_CLIENT_URL = 'https://frontend-six-alpha-ql6dtf32br.vercel.app';
const DEV_CLIENT_URL = 'http://localhost:5173';

export const normalizeOrigin = (value) =>
  typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';

const parseConfiguredClientUrls = () => {
  if (!process.env.CLIENT_URL) return [];
  return process.env.CLIENT_URL.split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
};

export const getAllowedOrigins = () => {
  const defaults = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'https://booking-murex-three.vercel.app',
    PRODUCTION_CLIENT_URL,
  ];
  return Array.from(new Set([...defaults, ...parseConfiguredClientUrls()]));
};

export const resolveClientUrl = (req = null) => {
  const allowed = getAllowedOrigins();

  const requestOrigin = normalizeOrigin(req?.headers?.origin);
  if (requestOrigin && allowed.includes(requestOrigin)) {
    return requestOrigin;
  }

  const referer = req?.headers?.referer;
  if (typeof referer === 'string' && referer) {
    try {
      const refererOrigin = normalizeOrigin(new URL(referer).origin);
      if (allowed.includes(refererOrigin)) {
        return refererOrigin;
      }
    } catch {
      // Ignore malformed referer header
    }
  }

  const configured = parseConfiguredClientUrls();
  if (configured.length > 0) {
    return configured[0];
  }

  return process.env.NODE_ENV === 'production' || process.env.VERCEL
    ? PRODUCTION_CLIENT_URL
    : DEV_CLIENT_URL;
};
