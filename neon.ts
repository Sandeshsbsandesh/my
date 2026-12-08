/**
 * Neon Managed Auth flag for when you run `neon deploy` with @neon/config.
 * Until Managed Auth is enabled on the branch, the app uses /api/crm/auth
 * (email + password and email OTP) with AUTH_SECRET JWTs.
 */
export default {
  auth: true,
}
