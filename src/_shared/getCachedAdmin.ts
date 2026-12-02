import { cache, serialize } from 'swr/_internal'

/*
Best-effort read of the logged-in admin from SWR's in-memory cache.

Why not useUser()?
  useUser() is a React hook — it can't run from plain helpers like api().

Why not document.cookie / decode the JWT?
  The siv-jwt cookie is httpOnly (via the `cookies` package defaults),
  so JS can't read it.

Why swr/_internal?
  SWR's public API has no sync "get cached value without revalidating".
  mutate(key) would hit the network — bad while we're already timing out.
  cache.get is the sync path; `_internal` is the only export that exposes it.

Assumptions:
  - Key must stay in sync with jwt_api_path in src/admin/auth.ts
  - Returns undefined unless useUser() has already populated SWR in this JS session (cookie alone is not enough). Expected misses: voter pages, logged-out, SSR.
*/
export function getCachedAdmin(): undefined | { email?: string; name?: string } {
  try {
    const [key] = serialize('/api/validate-admin-jwt')
    return cache.get(key)?.data
  } catch {
    return undefined
  }
}
