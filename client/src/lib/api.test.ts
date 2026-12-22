import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A 401 must end the dashboard session ONLY when it is our auth saying so.
// Discover/probe endpoints relay an upstream provider's 401 with its status
// intact ("the endpoint rejected the key"); treating any 401 as session-expired
// signed the operator out every time they tested a bad provider key.

const TOKEN_KEY = 'freellmapi_dashboard_token'

function makeStorage(): Storage {
  const store = new Map<string, string>()
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    get length() { return store.size },
  } as Storage
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('apiFetch 401 handling', () => {
  let events: string[]

  beforeEach(() => {
    events = []
    vi.stubGlobal('localStorage', makeStorage())
    vi.stubGlobal('window', { dispatchEvent: (e: Event) => { events.push(e.type); return true } })
    // Node's CustomEvent (>=19) works; make sure it exists either way.
    if (typeof globalThis.CustomEvent === 'undefined') {
      vi.stubGlobal('CustomEvent', class extends Event {})
    }
    localStorage.setItem(TOKEN_KEY, 'session-token')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('clears the token and fires the unauthorized event on a session 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, {
      error: { message: 'Authentication required', type: 'authentication_error' },
    })))
    const { apiFetch } = await import('./api')

    await expect(apiFetch('/api/keys')).rejects.toMatchObject({ status: 401, code: 'authentication_error' })
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(events).toContain('freellmapi:unauthorized')
  })

  it('keeps the session when a discover/probe relays an upstream 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, {
      error: { message: 'The endpoint rejected the key (HTTP 401)', type: 'upstream_error' },
    })))
    const { apiFetch } = await import('./api')

    await expect(apiFetch('/api/keys/custom/discover-models', { method: 'POST', body: '{}' }))
      .rejects.toMatchObject({ status: 401, code: 'upstream_error' })
    expect(localStorage.getItem(TOKEN_KEY)).toBe('session-token')
    expect(events).toHaveLength(0)
  })

  it('keeps the session on an untyped 401 rather than guessing it expired', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, { error: { message: 'nope' } })))
    const { apiFetch } = await import('./api')

    await expect(apiFetch('/api/whatever')).rejects.toMatchObject({ status: 401 })
    expect(localStorage.getItem(TOKEN_KEY)).toBe('session-token')
    expect(events).toHaveLength(0)
  })
})

describe('dashboard API routing', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('preserves the default relative URL for bundled and development dashboards', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '')
    const { apiRequestUrl } = await import('./api')
    expect(apiRequestUrl('/api/ping')).toBe('/api/ping')
  })

  it('uses the configured gateway for JSON, streaming and downloads', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://gateway.example.com/')
    const { apiRequestUrl, apiEndpointOrigin, apiFetch } = await import('./api')
    expect(apiRequestUrl('/api/ping')).toBe('https://gateway.example.com/api/ping')
    expect(apiRequestUrl('/v1/chat/completions')).toBe('https://gateway.example.com/v1/chat/completions')
    expect(apiRequestUrl('/api/backups/1/download')).toBe('https://gateway.example.com/api/backups/1/download')
    expect(apiEndpointOrigin()).toBe('https://gateway.example.com')
    const fetchMock = vi.fn(async () => jsonResponse(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', makeStorage())
    await expect(apiFetch('/api/ping')).resolves.toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledWith('https://gateway.example.com/api/ping', expect.any(Object))
  })
})

describe('public demo protection', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  it('does not forward prompts, mutations or stored credentials in demo mode', async () => {
    vi.stubEnv('VITE_DEMO_MODE', 'true')
    vi.stubEnv('VITE_API_BASE_URL', 'https://unrelated.example.com')
    const { apiFetch, apiRequestUrl, getToken } = await import('./api')
    vi.stubGlobal('localStorage', makeStorage())
    localStorage.setItem(TOKEN_KEY, 'production-session-never-send')
    expect(getToken()).toBeNull()
    expect(apiRequestUrl('/api/ping')).toBe('/api/ping')
    expect(() => apiRequestUrl('/v1/chat/completions')).toThrow('read-only')
    expect(() => apiRequestUrl('/api/keys/export?format=json')).toThrow('read-only')
    const mockedFetch = vi.fn(async (_url: string, _options: RequestInit) => jsonResponse(200, { ok: true }))
    vi.stubGlobal('fetch', mockedFetch)
    await expect(apiFetch('/api/keys', { method: 'POST', body: '{"key":"never-send"}' })).rejects.toThrow('read-only')
    expect(mockedFetch).not.toHaveBeenCalled()
    await apiFetch('/api/ping', { headers: { Authorization: 'Bearer never-send' } })
    const options = mockedFetch.mock.calls[0]?.[1] as RequestInit
    expect(new Headers(options.headers).has('Authorization')).toBe(false)
  })
})
