import { accountRequest } from './account-api.js';

async function verifyStaff() {
  const expectedRole = location.hash.slice(1);
  if (!['admin', 'owner'].includes(expectedRole)) {
    location.replace('/account.html');
    return;
  }
  try {
    const current = await accountRequest('session');
    if (current.stage !== 'active' || current.role !== expectedRole) {
      location.replace('/account.html');
      return;
    }
    await accountRequest('staff', { expectedRole });
    document.getElementById('staff-heading').textContent = expectedRole === 'owner' ? 'Owner access' : 'Admin access';
    document.getElementById('staff-status').textContent = 'Staff sign-in verified. Research and survey intake are not enabled.';
  } catch {
    location.replace('/account.html');
  }
}

window.addEventListener('pageshow', () => void verifyStaff());
window.addEventListener('hashchange', () => void verifyStaff());
