import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedOrigins, normalizeOrigin, resolveClientUrl } from './clientUrl.js';

test('normalizes CLIENT_URL with trailing slashes and comma-separated origins', () => {
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.CLIENT_URL = 'https://frontend-six-alpha-ql6dtf32br.vercel.app/, http://localhost:5173/';

  try {
    assert.equal(normalizeOrigin('https://frontend-six-alpha-ql6dtf32br.vercel.app/'), 'https://frontend-six-alpha-ql6dtf32br.vercel.app');
    const allowed = getAllowedOrigins();
    assert.ok(allowed.includes('https://frontend-six-alpha-ql6dtf32br.vercel.app'));
    assert.ok(allowed.includes('http://localhost:5173'));
    assert.equal(resolveClientUrl(), 'https://frontend-six-alpha-ql6dtf32br.vercel.app');
  } finally {
    if (previousClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousClientUrl;
  }
});

test('prefers matching request origin for reset and email links', () => {
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.CLIENT_URL = 'https://frontend-six-alpha-ql6dtf32br.vercel.app/';

  try {
    const prodUrl = resolveClientUrl({
      headers: { origin: 'https://frontend-six-alpha-ql6dtf32br.vercel.app/' },
    });
    assert.equal(prodUrl, 'https://frontend-six-alpha-ql6dtf32br.vercel.app');

    const localUrl = resolveClientUrl({
      headers: { origin: 'http://localhost:5173' },
    });
    assert.equal(localUrl, 'http://localhost:5173');
  } finally {
    if (previousClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousClientUrl;
  }
});
