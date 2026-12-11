import { handleAuth } from '../server/sume-auth.mjs';

export default {
  fetch(request) {
    if (process.env.VERCEL || new URL(request.url).hostname !== 'localhost') {
      return Response.json({ error: 'preview_auth_disabled' }, {
        status: 503,
        headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
      });
    }
    return handleAuth(request, process.env);
  },
};
