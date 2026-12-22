// This is a public portfolio preview, not a login or access-control bypass.
// Both the build flag and the server's explicit demo response must be present.
export function isDemoMode(): boolean {
  return import.meta.env.VITE_DEMO_MODE === 'true'
}
