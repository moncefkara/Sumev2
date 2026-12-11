import { handleAuth } from '../server/sume-auth.mjs';

const developmentProject = 'dpxrnonypoyzabzjiafx';

export default {
  fetch(request) {
    const env = process.env;
    const ref = env.SUME_AUTH_PRODUCTION_PROJECT_REF;
    const enabled = env.VERCEL === '1'
      && env.VERCEL_ENV === 'production'
      && env.SUME_AUTH_ENABLED === '1'
      && env.SUME_LOCAL_AUTH_TEST !== '1'
      && typeof ref === 'string'
      && /^[a-z0-9]{20}$/.test(ref)
      && ref !== developmentProject
      && env.SUME_AUTH_PROJECT_URL === `https://${ref}.supabase.co`;
    if (enabled) return handleAuth(request, env);
    return Response.json({ error: 'unavailable' }, {
      status: 503,
      headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};
