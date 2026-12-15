export type AdminPlanFields = {
  email_verified_at?: unknown
  plan?: string
}

/** Missing `plan` ==> grandfathered Pro
 * `plan === 'free'` ==> free, aka Community Edition */
export const isProAdmin = (admin?: AdminPlanFields | null) => admin?.plan !== 'free'

/** Free accounts without `email_verified_at` show the verify banner. Grandfathered admins (no plan) do not. */
export const needsEmailVerification = (admin?: AdminPlanFields | null) =>
  admin?.plan === 'free' && !admin?.email_verified_at
