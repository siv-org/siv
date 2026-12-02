import { afterEach, expect, test } from 'bun:test'
import { cache, serialize } from 'swr/_internal'

import { getCachedAdmin } from './getCachedAdmin'

// getCachedAdmin relies on swr/_internal (cache + serialize)....
// These tests are to catch if that private API drifts under us.

const [jwtKey] = serialize('/api/validate-admin-jwt')

afterEach(() => {
  cache.delete(jwtKey)
})

test('returns admin from SWR cache when useUser has loaded', () => {
  cache.set(jwtKey, { data: { email: 'david@siv.org', name: 'David' } })
  expect(getCachedAdmin()).toEqual({ email: 'david@siv.org', name: 'David' })
})

test('returns undefined when SWR has no admin payload', () => {
  expect(getCachedAdmin()).toBeUndefined()
})
