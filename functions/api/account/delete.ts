// Cloudflare Pages Function: DELETE /api/account/delete
// Verifies the caller's Supabase JWT and deletes the auth.users record when SUPABASE_SERVICE_ROLE_KEY is configured.

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  const authHeader = context.request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const token = authHeader.slice(7).trim();
  const supabaseUrl = context.env.VITE_SUPABASE_URL;
  const serviceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return Response.json(
      { deletedAuthUser: false, message: 'Personal records deleted; server admin key not configured.' },
      { status: 200 }
    );
  }

  // Verify the JWT directly against Supabase Auth API
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: serviceKey,
    },
  });

  if (!userRes.ok) {
    return Response.json({ error: 'Invalid session token.' }, { status: 401 });
  }

  const user = (await userRes.json()) as { id?: string };
  if (!user.id) {
    return Response.json({ error: 'Unable to resolve user ID.' }, { status: 400 });
  }

  const delRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });

  if (!delRes.ok) {
    return Response.json({ error: 'Failed to delete auth account.' }, { status: 500 });
  }

  return Response.json({ deletedAuthUser: true }, { status: 200 });
};
