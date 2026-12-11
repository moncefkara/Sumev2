export function profileName(value) {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  if (!name || [...name].length > 80 || /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(name)) return null;
  return name;
}

export async function riderProfile(request, tokens, userId, name) {
  const query = new URLSearchParams({ select: 'display_name', user_id: `eq.${userId}` });
  const auth = { access: tokens.access };
  if (name === undefined) {
    const read = await request(query, { ...auth, method: 'GET' });
    if (!read.ok || !Array.isArray(read.data) || read.data.length > 1) throw new Error('profile_read');
    return read.data[0]?.display_name ?? '';
  }

  // The database supplies auth.uid() on insert. Neither the browser nor a service key writes user_id.
  const options = { ...auth, body: { display_name: name }, prefer: 'return=representation' };
  const update = () => request(query, { ...options, method: 'PATCH' });
  let result = await update();
  if (result.ok && Array.isArray(result.data) && result.data.length === 0) {
    result = await request(new URLSearchParams({ select: 'display_name' }), { ...options, method: 'POST' });
    if (result.status === 409 && result.data?.code === '23505') result = await update();
  }
  if (!result.ok || result.data?.length !== 1 || result.data[0].display_name !== name) throw new Error('profile_write');
  return name;
}
