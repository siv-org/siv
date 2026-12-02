import { getCachedAdmin } from './_shared/getCachedAdmin'

/** Fetch `/api/${route}`. Optional json `body` */
export const api = (route: string, body?: Record<string, unknown>) =>
  fetch(`/api/${route}`, {
    body: JSON.stringify(body),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    method: 'POST',
  }).then((res) => {
    // Special handler to alert server-admin on 504 Timeouts
    // (server process was killed, couldn't run normal error-handling)
    if (res.status !== 504) return res

    // Skip if the route itself is a pushover route, to avoid infinite recursion.
    if (route.replace(/^\//, '') === 'pushover') return res

    const admin = getCachedAdmin()
    api('pushover', {
      message: [
        admin?.email ? `admin: ${admin.name ? `${admin.name} ` : ''}<${admin.email}>` : null,
        `route: ${route}`,
        `page: ${typeof window !== 'undefined' ? window.location.href : ''}`,
        body != null ? `body: ${JSON.stringify(body)}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
      title: 'API 504 - Server Timeout',
    })

    // Return the original response, so the caller can handle the timeout.
    return res
  })

/** https://github.com/dsernst/siv/commit/06769538edcb054f26b09f2c6a192dbe1166a39a */
export const vercel60secondTimeout = (route: string, body?: Record<string, unknown>) =>
  fetch(`https://siv-git-better-unlock-error-sivteam.vercel.app/api/election/foobar/admin/unlock`, {
    body: JSON.stringify(body),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  })

/** https://github.com/dsernst/siv-blog/blob/main/pages/api/timeout.ts */
export const vercel10secondTimeout = (route: string, body?: Record<string, unknown>) =>
  fetch(`https://blog.siv.org/api/timeout`, {
    body: JSON.stringify(body),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  })
