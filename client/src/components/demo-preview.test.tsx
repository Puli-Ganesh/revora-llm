// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
// The checked-in snapshot is public catalog/empty-state data only.
// @ts-ignore - generated ESM fixture has no declaration file
import snapshot from '../../../demo/snapshot.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('shows the public demo dashboard and unconfigured catalog without authenticating', async () => {
  vi.stubEnv('VITE_DEMO_MODE', 'true')
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({matches:false, addEventListener(){}, removeEventListener(){},addListener(){},removeListener(){}}))
  vi.stubGlobal('ResizeObserver', class {observe(){} disconnect(){} unobserve(){}})
  vi.stubGlobal('IntersectionObserver', class {observe(){} disconnect(){} unobserve(){}})
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'https://preview.invalid')
    if (url.pathname === '/') return new Response('<html></html>', {status:200})
    const data = snapshot[url.pathname]
    return new Response(JSON.stringify(data ?? {error:{message:'Unknown preview route'}}), {status:data === undefined ? 404 : 200, headers:{'content-type':'application/json'}})
  }))
  window.history.replaceState({}, '', '/models/chat')
  const host=document.createElement('div')
  document.body.appendChild(host)
  const root=createRoot(host)
  try {
    await act(async()=>root.render(<App/>))
    for(let i=0;i<14;i++) await act(async()=>{await new Promise(resolve=>setTimeout(resolve,20))})
    expect(host.textContent).toContain('Revora-LLM portfolio preview')
    expect(host.textContent).not.toContain("Can't reach the server")
    expect(host.querySelector('table')).not.toBeNull()
    expect(host.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
    expect(host.textContent).toMatch(/GPT-4o|Gemini|Llama/)
  } finally {
    await act(async()=>root.unmount())
    host.remove()
    window.history.replaceState({}, '', '/')
  }
})
