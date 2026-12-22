import snapshot from './demo-snapshot.json'

const catalog: Record<string, unknown> = snapshot
const READ_ONLY = 'This frontend preview is read-only. Live LLM calls, credentials and server changes are disabled.'

export interface ApiError extends Error {
  status?: number
  code?: string
}
function unavailable(message: string, status: number, code: string): ApiError {
  return Object.assign(new Error(message), { status, code })
}

// These helpers remain for the existing UI components, but no route here
// points to a live service or sends a request.
export function apiRequestUrl(_path: string): string {
  throw unavailable(READ_ONLY, 403, 'preview_read_only')
}
export function apiEndpointOrigin(): string {
  // Example-only origin for code snippets. The portfolio has no public API.
  return 'https://api.example.invalid'
}
export function getToken(): string | null { return null }
export function setToken(_token: string): void { /* no credential storage */ }
export function clearToken(): void { /* no credential storage */ }
export const UNAUTHORIZED_EVENT = 'freellmapi:unauthorized'
export async function logout(): Promise<void> { /* public preview, no session */ }

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  // A local data adapter, not fetch or a serverless function. This works
  // regardless of Vercel environment variables and without a network.
  const method = (options?.method ?? 'GET').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') {
    throw unavailable(READ_ONLY, 403, 'preview_read_only')
  }
  const url = new URL(path, 'https://preview.invalid')
  if (url.origin !== 'https://preview.invalid' || !url.pathname.startsWith('/api/')) {
    throw unavailable(READ_ONLY, 403, 'preview_read_only')
  }
  if (url.pathname === '/api/ping') {
    return { mode: 'preview', readOnly: true, liveProviders: false, status: 'local' } as T
  }
  let key = url.pathname
  if (key === '/api/media/usage') key += '?modality=' + (url.searchParams.get('modality') ?? 'image')
  if (Object.prototype.hasOwnProperty.call(catalog, key)) {
    return structuredClone(catalog[key]) as T
  }
  throw unavailable('This action is not available in the frontend preview.', 404, 'preview_unavailable')
}
