/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORE_NAME?: string
  readonly VITE_INSTAGRAM_HANDLE?: string
  readonly VITE_WHATSAPP_NUMBER?: string
  readonly VITE_FREE_SHIPPING_MIN?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}