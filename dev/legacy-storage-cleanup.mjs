const CREDENTIAL_KEYS = [
  'sume_admin_accounts',
  'sume_admin_session',
  'sume_admin_session_v2',
  'sume_owner_session',
  'sume_rider_accounts',
  'sume_rider_session',
];
const PROTOTYPE_DATA_KEYS = [
  'sume_surveys',
  'sume_suggestions',
  'sume_supporters',
  'sume_contacts',
];

// Explicit opt-in only. Never read, log, back up, or transmit stored values.
export function purgeLegacySumeStorage({ includePrototypeData = false, browser = globalThis } = {}) {
  const keys = includePrototypeData ? [...CREDENTIAL_KEYS, ...PROTOTYPE_DATA_KEYS] : CREDENTIAL_KEYS;
  const failures = [];

  for (const storage of ['localStorage', 'sessionStorage']) {
    let area;
    try {
      area = browser[storage];
      if (!area) throw new Error('Storage is unavailable.');
    } catch {
      failures.push({ storage });
      continue;
    }
    for (const key of keys) {
      try {
        area.removeItem(key);
      } catch {
        failures.push({ storage, key });
      }
    }
  }

  return { ok: failures.length === 0, failures };
}
