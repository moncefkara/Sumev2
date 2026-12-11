import { handleAuth } from '../server/sume-auth.mjs';

const previewOrigin = 'https://sume-git-codex-website-preview-sume6.vercel.app';
const developmentProject = 'https://dpxrnonypoyzabzjiafx.supabase.co';
const reviewActions = new Set(['session', 'login', 'logout', 'profile', 'save_profile']);

export default {
  fetch(request) {
    const url = new URL(request.url);
    const previewEnabled = process.env.VERCEL_ENV === 'preview'
      && process.env.VERCEL_GIT_COMMIT_REF === 'codex/website-preview'
      && process.env.SUME_ENABLE_DEV_PREVIEW_AUTH === '1'
      && process.env.SUME_APP_ORIGIN === previewOrigin
      && url.origin === previewOrigin
      && process.env.SUME_AUTH_PROJECT_URL === developmentProject;
    if (previewEnabled && reviewActions.has(url.searchParams.get('action') || 'session')) {
      return handleAuth(request, process.env);
    }
    if (process.env.VERCEL || url.hostname !== 'localhost') {
      return Response.json({ error: 'preview_auth_disabled' }, {
        status: 503,
        headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
      });
    }
    return handleAuth(request, process.env);
  },
};
