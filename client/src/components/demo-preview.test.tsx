// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('shows the public demo dashboard and unconfigured catalog without authenticating', async () => {
  vi.stubEnv('VITE_DEMO_MODE', 'false')
  vi.stubEnv('VITE_API_BASE_URL', 'https://old-backend.invalid')
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({matches:false, addEventListener(){}, removeEventListener(){},addListener(){},removeListener(){}}))
  vi.stubGlobal('ResizeObserver', class {observe(){} disconnect(){} unobserve(){}})
  vi.stubGlobal('IntersectionObserver', class {observe(){} disconnect(){} unobserve(){}})
  const network = vi.fn(() => { throw new Error('All network requests are disabled') })
  vi.stubGlobal('fetch', network)
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: () => {} })
  window.history.replaceState({}, '', '/')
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
    for (const page of ['/models/embeddings','/models/image','/models/video','/models/audio','/models/fusion','/keys','/agents','/analytics','/logs','/premium','/playground']) {
      await act(async () => {
        window.history.pushState({}, '', page)
        window.dispatchEvent(new PopStateEvent('popstate'))
      })
      for(let i=0;i<4;i++) await act(async()=>{await new Promise(resolve=>setTimeout(resolve,20))})
      expect(host.querySelector('main'), page).not.toBeNull()
      expect(host.textContent, page).not.toContain('Something went wrong')
      expect(host.textContent, page).not.toContain("Can't reach the server")
    }
    const prompt = host.querySelector('textarea')
    expect(prompt).not.toBeNull()
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(prompt, 'Hello from the local preview')
      prompt!.dispatchEvent(new Event('input', {bubbles:true}))
    })
    const send = host.querySelector<HTMLButtonElement>('button[aria-label="Send"]')
    expect(send).not.toBeNull()
    expect(send!.disabled).toBe(false)
    await act(async()=>send!.click())
    expect(host.textContent).toContain('Sample response — frontend preview')
    expect(network).not.toHaveBeenCalled()
  } finally {
    await act(async()=>root.unmount())
    host.remove()
    window.history.replaceState({}, '', '/')
  }
})
