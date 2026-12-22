/// <reference types="vite/client" />

declare const __SERVER_PORT__: string

interface ImportMetaEnv {
  readonly VITE_DEMO_MODE?: string
  /** Optional public origin of the separately hosted gateway, e.g. https://api.example.com. */
  readonly VITE_API_BASE_URL?: string
}
