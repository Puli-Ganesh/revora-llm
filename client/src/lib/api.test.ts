import { afterEach, expect, it, vi } from 'vitest'
import { apiFetch, apiRequestUrl, apiEndpointOrigin, getToken } from './api'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
it('loads local data regardless of old environment variables and without fetch', async () => {
  vi.stubEnv('VITE_DEMO_MODE', 'false')
  vi.stubEnv('VITE_API_BASE_URL', 'https://old-backend.invalid')
  const network = vi.fn(() => { throw new Error('Network disabled') })
  vi.stubGlobal('fetch', network)
  const models = await apiFetch<unknown[]>('/api/fallback')
  expect(models.length).toBe(99)
  models.length = 0
  expect((await apiFetch<unknown[]>('/api/fallback')).length).toBe(99)
  await expect(apiFetch('/api/auth/status')).resolves.toMatchObject({ authenticated: false, demo: true })
  await expect(apiFetch('/api/settings/api-key')).resolves.toEqual({ apiKey: '' })
  await expect(apiFetch('/api/media/usage?modality=image')).resolves.toBeTruthy()
  await expect(apiFetch('/api/analytics/summary?range=7d')).resolves.toBeTruthy()
  expect(getToken()).toBeNull()
  expect(network).not.toHaveBeenCalled()
})
it('never sends credentials, mutations, inference or export requests', async () => {
  const network = vi.fn(() => { throw new Error('Network disabled') })
  vi.stubGlobal('fetch', network)
  await expect(apiFetch('/api/keys', { method: 'POST', body: '{"key":"not-sent"}' })).rejects.toMatchObject({ status: 403 })
  await expect(apiFetch('/api/auth/login', { method: 'POST' })).rejects.toMatchObject({ status: 403 })
  await expect(apiFetch('/api/not-in-snapshot')).rejects.toMatchObject({ status: 404 })
  await expect(apiFetch('https://example.com/api/fallback')).rejects.toMatchObject({ status: 403 })
  expect(() => apiRequestUrl('/v1/chat/completions')).toThrow('read-only')
  expect(() => apiRequestUrl('/api/keys/export')).toThrow('read-only')
  expect(apiEndpointOrigin()).toBe('https://api.example.invalid')
  expect(network).not.toHaveBeenCalled()
})
